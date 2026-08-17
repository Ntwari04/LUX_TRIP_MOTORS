import { Module } from '@nestjs/common';
import { EmailProvider } from './email.provider';
import { NotificationsService } from './notifications.service';
import { SmsProvider } from './sms.provider';

@Module({
  providers: [NotificationsService, EmailProvider, SmsProvider],
  exports: [NotificationsService],
})
export class NotificationsModule {}
