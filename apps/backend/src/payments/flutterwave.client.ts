import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

export interface InitializePaymentParams {
  txRef: string;
  amount: number;
  currency: string;
  redirectUrl: string;
  customer: { email?: string; phoneNumber: string; name: string };
  title: string;
}

export interface FlutterwaveVerifiedTransaction {
  id: number;
  txRef: string;
  status: 'successful' | 'failed' | string;
  amount: number;
  currency: string;
  raw: unknown;
}

export interface FlutterwaveRefundResult {
  success: boolean;
  providerReference?: string;
  errorMessage?: string;
  raw: unknown;
}

/**
 * Thin wrapper around Flutterwave's Standard API v3 (hosted checkout).
 * The frontend never sees raw card/MoMo credentials — it only ever gets
 * redirected to the hosted `link` returned by initializePayment.
 */
@Injectable()
export class FlutterwaveClient {
  private readonly logger = new Logger(FlutterwaveClient.name);

  constructor(private config: ConfigService) {}

  private get baseUrl() {
    return this.config.get<string>('flutterwave.baseUrl');
  }

  private get secretKey() {
    return this.config.get<string>('flutterwave.secretKey');
  }

  async initializePayment(params: InitializePaymentParams): Promise<{ link: string }> {
    try {
      const response = await axios.post(
        `${this.baseUrl}/payments`,
        {
          tx_ref: params.txRef,
          amount: params.amount,
          currency: params.currency,
          redirect_url: params.redirectUrl,
          customer: {
            email: params.customer.email,
            phonenumber: params.customer.phoneNumber,
            name: params.customer.name,
          },
          customizations: { title: params.title },
          payment_options: 'card,mobilemoneyrwanda',
        },
        { headers: { Authorization: `Bearer ${this.secretKey}` } },
      );

      const link = response.data?.data?.link;
      if (!link) {
        throw new Error('Flutterwave did not return a checkout link');
      }
      return { link };
    } catch (error) {
      this.logger.error('Failed to initialize Flutterwave payment', error as Error);
      throw new ServiceUnavailableException('Unable to start payment, please try again shortly');
    }
  }

  /**
   * Re-fetches transaction state directly from Flutterwave. This is the
   * source of truth for payment confirmation — the webhook payload itself
   * is only a trigger to look this up, never trusted on its own.
   */
  async verifyTransaction(transactionId: string | number): Promise<FlutterwaveVerifiedTransaction> {
    try {
      const response = await axios.get(`${this.baseUrl}/transactions/${transactionId}/verify`, {
        headers: { Authorization: `Bearer ${this.secretKey}` },
      });

      const data = response.data?.data;
      return {
        id: data?.id,
        txRef: data?.tx_ref,
        status: data?.status,
        amount: data?.amount,
        currency: data?.currency,
        raw: response.data,
      };
    } catch (error) {
      this.logger.error(`Failed to verify Flutterwave transaction ${transactionId}`, error as Error);
      throw new ServiceUnavailableException('Unable to verify payment status');
    }
  }

  /**
   * Requests a refund (full or partial) of a previously successful transaction.
   * Unlike verifyTransaction, this does NOT throw on failure — a refund
   * being declined or erroring is an expected outcome the caller records as
   * a FAILED Refund row rather than an exception (MoMo refund support in
   * particular may be limited/unavailable depending on your Flutterwave
   * account and country — verify this directly with Flutterwave).
   */
  async refundTransaction(transactionId: string, amount?: number): Promise<FlutterwaveRefundResult> {
    try {
      const response = await axios.post(
        `${this.baseUrl}/transactions/${transactionId}/refund`,
        amount !== undefined ? { amount } : {},
        { headers: { Authorization: `Bearer ${this.secretKey}` } },
      );

      const status = response.data?.status;
      if (status !== 'success') {
        return { success: false, errorMessage: response.data?.message ?? 'Refund request was not accepted', raw: response.data };
      }

      return { success: true, providerReference: String(response.data?.data?.id ?? ''), raw: response.data };
    } catch (error) {
      this.logger.error(`Failed to refund Flutterwave transaction ${transactionId}`, error as Error);
      const message = axios.isAxiosError(error) ? (error.response?.data?.message ?? error.message) : 'Refund request failed';
      return { success: false, errorMessage: message, raw: axios.isAxiosError(error) ? error.response?.data : undefined };
    }
  }
}
