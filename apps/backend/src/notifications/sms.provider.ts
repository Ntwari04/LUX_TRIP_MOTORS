import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

@Injectable()
export class SmsProvider {
  private readonly logger = new Logger(SmsProvider.name);

  constructor(private config: ConfigService) {}

  async send(toPhone: string, message: string): Promise<void> {
    const apiKey = this.config.get<string>('africastalking.apiKey')!;
    const username = this.config.get<string>('africastalking.username')!;
    const senderId = this.config.get<string>('africastalking.senderId')!;

    if (!apiKey || apiKey.startsWith('placeholder')) {
      this.logger.warn(`[SmsProvider] AFRICASTALKING_API_KEY not configured — skipping SMS to ${toPhone}: "${message}"`);
      return;
    }

    const isSandbox = username === 'sandbox';
    const baseUrl = isSandbox
      ? 'https://api.sandbox.africastalking.com/version1/messaging'
      : 'https://api.africastalking.com/version1/messaging';

    try {
      await axios.post(
        baseUrl,
        new URLSearchParams({
          username,
          to: toPhone,
          message,
          from: senderId,
        }).toString(),
        {
          headers: {
            apiKey,
            Accept: 'application/json',
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        },
      );
    } catch (error) {
      this.logger.error(`Failed to send SMS to ${toPhone}`, error as Error);
    }
  }
}
