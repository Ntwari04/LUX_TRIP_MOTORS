import { Injectable } from '@nestjs/common';
import { Booking, Customer, Payment, Vehicle } from '@prisma/client';
import { EmailProvider } from './email.provider';
import { SmsProvider } from './sms.provider';

@Injectable()
export class NotificationsService {
  constructor(
    private email: EmailProvider,
    private sms: SmsProvider,
  ) {}

  async sendBookingConfirmation(
    booking: Booking,
    vehicle: Pick<Vehicle, 'make' | 'model' | 'plateNumber'>,
    customer: Pick<Customer, 'fullName' | 'phone' | 'email'>,
  ): Promise<void> {
    const subject = `Booking confirmed — ${booking.bookingRef}`;
    const text =
      `Hi ${customer.fullName}, your booking ${booking.bookingRef} for the ${vehicle.make} ${vehicle.model} ` +
      `(${vehicle.plateNumber}) is confirmed. Pickup: ${booking.startAt.toISOString()} at ${booking.pickupLocation}. ` +
      `Return: ${booking.endAt.toISOString()} at ${booking.returnLocation}.`;

    await this.sms.send(customer.phone, text);
    if (customer.email) {
      await this.email.send(customer.email, subject, `<p>${text}</p>`, text);
    }
  }

  async sendPaymentReceipt(
    booking: Pick<Booking, 'bookingRef'>,
    payment: Pick<Payment, 'amount' | 'currency' | 'providerTxRef'>,
    customer: Pick<Customer, 'fullName' | 'phone' | 'email'>,
  ): Promise<void> {
    const subject = `Payment received — ${booking.bookingRef}`;
    const text =
      `Hi ${customer.fullName}, we received your payment of ${payment.amount} ${payment.currency} ` +
      `for booking ${booking.bookingRef} (ref: ${payment.providerTxRef}). Thank you for choosing Lux Trip Motors.`;

    await this.sms.send(customer.phone, text);
    if (customer.email) {
      await this.email.send(customer.email, subject, `<p>${text}</p>`, text);
    }
  }

  async sendBookingCancelled(
    booking: Pick<Booking, 'bookingRef'>,
    customer: Pick<Customer, 'fullName' | 'phone' | 'email'>,
    reason?: string | null,
  ): Promise<void> {
    const subject = `Booking cancelled — ${booking.bookingRef}`;
    const text = `Hi ${customer.fullName}, your booking ${booking.bookingRef} has been cancelled.${reason ? ` Reason: ${reason}` : ''}`;

    await this.sms.send(customer.phone, text);
    if (customer.email) {
      await this.email.send(customer.email, subject, `<p>${text}</p>`, text);
    }
  }

  async sendPickupReminder(
    booking: Pick<Booking, 'bookingRef' | 'startAt' | 'pickupLocation'>,
    vehicle: Pick<Vehicle, 'make' | 'model'>,
    customer: Pick<Customer, 'fullName' | 'phone' | 'email'>,
  ): Promise<void> {
    const subject = `Reminder: pickup tomorrow — ${booking.bookingRef}`;
    const text =
      `Hi ${customer.fullName}, this is a reminder that your ${vehicle.make} ${vehicle.model} is due for pickup ` +
      `at ${booking.startAt.toLocaleString()} from ${booking.pickupLocation}. Booking ${booking.bookingRef}.`;

    await this.sms.send(customer.phone, text);
    if (customer.email) {
      await this.email.send(customer.email, subject, `<p>${text}</p>`, text);
    }
  }

  async sendReturnReminder(
    booking: Pick<Booking, 'bookingRef' | 'endAt' | 'returnLocation'>,
    vehicle: Pick<Vehicle, 'make' | 'model'>,
    customer: Pick<Customer, 'fullName' | 'phone' | 'email'>,
  ): Promise<void> {
    const subject = `Reminder: return due tomorrow — ${booking.bookingRef}`;
    const text =
      `Hi ${customer.fullName}, this is a reminder that your ${vehicle.make} ${vehicle.model} is due for return ` +
      `by ${booking.endAt.toLocaleString()} at ${booking.returnLocation}. Booking ${booking.bookingRef}.`;

    await this.sms.send(customer.phone, text);
    if (customer.email) {
      await this.email.send(customer.email, subject, `<p>${text}</p>`, text);
    }
  }

  async sendPaymentFailed(
    booking: Pick<Booking, 'bookingRef'>,
    customer: Pick<Customer, 'fullName' | 'phone' | 'email'>,
    reason?: string | null,
  ): Promise<void> {
    const subject = `Payment failed — ${booking.bookingRef}`;
    const text =
      `Hi ${customer.fullName}, your payment for booking ${booking.bookingRef} did not go through` +
      `${reason ? ` (${reason})` : ''}. Please try again before your booking hold expires.`;

    await this.sms.send(customer.phone, text);
    if (customer.email) {
      await this.email.send(customer.email, subject, `<p>${text}</p>`, text);
    }
  }

  async sendRefundProcessed(
    booking: Pick<Booking, 'bookingRef'>,
    customer: Pick<Customer, 'fullName' | 'phone' | 'email'>,
    amount: number,
    currency: string,
  ): Promise<void> {
    const subject = `Refund processed — ${booking.bookingRef}`;
    const text = `Hi ${customer.fullName}, we've processed a refund of ${amount.toLocaleString()} ${currency} for booking ${booking.bookingRef}.`;

    await this.sms.send(customer.phone, text);
    if (customer.email) {
      await this.email.send(customer.email, subject, `<p>${text}</p>`, text);
    }
  }
}
