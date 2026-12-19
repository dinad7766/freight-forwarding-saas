import {
  BadGatewayException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { type Transporter } from 'nodemailer';

export interface OutgoingEmail {
  to: string;
  subject: string;
  text: string;
}

@Injectable()
export class SmtpMailService {
  constructor(private readonly config: ConfigService) {}

  isConfigured(): boolean {
    const host = this.config.get<string>('SMTP_HOST')?.trim();
    const portValue = this.config.get<string>('SMTP_PORT')?.trim();
    const secureValue = this.config.get<string>('SMTP_SECURE')?.trim();
    const user = this.config.get<string>('SMTP_USER')?.trim();
    const password = this.config.get<string>('SMTP_PASS');
    const from = this.config.get<string>('SMTP_FROM')?.trim();
    const port = Number(portValue);

    return Boolean(
      host &&
        Number.isInteger(port) &&
        port >= 1 &&
        port <= 65535 &&
        (secureValue === 'true' || secureValue === 'false') &&
        user &&
        password &&
        from,
    );
  }

  async send(email: OutgoingEmail) {
    const { transporter, from } = this.createTransport();
    try {
      await transporter.sendMail({ from, ...email });
    } catch (error) {
      throw new BadGatewayException(
        'SMTP could not send the quote email. The quote status was not changed.',
        { cause: error },
      );
    }
  }

  private createTransport(): { transporter: Transporter; from: string } {
    const host = this.config.get<string>('SMTP_HOST')?.trim();
    const portValue = this.config.get<string>('SMTP_PORT')?.trim();
    const secureValue = this.config.get<string>('SMTP_SECURE')?.trim();
    const user = this.config.get<string>('SMTP_USER')?.trim();
    const password = this.config.get<string>('SMTP_PASS');
    const from = this.config.get<string>('SMTP_FROM')?.trim();
    if (!host || !portValue || !secureValue || !user || !password || !from) {
      throw new ServiceUnavailableException(
        'SMTP is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, and SMTP_FROM in apps/api/.env.',
      );
    }

    const port = Number(portValue);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new ServiceUnavailableException(
        'SMTP_PORT must be between 1 and 65535.',
      );
    }
    if (secureValue !== 'true' && secureValue !== 'false') {
      throw new ServiceUnavailableException(
        'SMTP_SECURE must be either true or false.',
      );
    }

    return {
      transporter: nodemailer.createTransport({
        host,
        port,
        secure: secureValue === 'true',
        auth: { user, pass: password },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 20000,
      }),
      from,
    };
  }
}
