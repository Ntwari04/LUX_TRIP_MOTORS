import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

@Injectable()
export class EmailProvider {
  private readonly logger = new Logger(EmailProvider.name);

  constructor(private config: ConfigService) {}

  async send(to: string, subject: string, htmlBody: string, textBody: string): Promise<void> {
    const token = this.config.get<string>('postmark.serverToken');
    const from = this.config.get<string>('postmark.fromEmail');

    if (!token || token.startsWith('placeholder')) {
      this.logger.warn(`[EmailProvider] POSTMARK_SERVER_TOKEN not configured — skipping send to ${to}: "${subject}"`);
      return;
    }

    try {
      await axios.post(
        'https://api.postmarkapp.com/email',
        {
          From: from,
          To: to,
          Subject: subject,
          HtmlBody: htmlBody,
          TextBody: textBody,
          MessageStream: 'outbound',
        },
        {
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-Postmark-Server-Token': token,
          },
        },
      );
    } catch (error) {
      this.logger.error(`Failed to send email to ${to}`, error as Error);
    }
  }
}
