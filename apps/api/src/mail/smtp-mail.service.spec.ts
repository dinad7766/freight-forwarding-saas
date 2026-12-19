import { ConfigService } from '@nestjs/config';
import { describe, expect, it } from 'vitest';
import { SmtpMailService } from './smtp-mail.service.js';

describe('SmtpMailService', () => {
  it('reports whether SMTP settings are complete and valid', () => {
    const unconfigured = new SmtpMailService(new ConfigService({}));
    const configured = new SmtpMailService(
      new ConfigService({
        SMTP_HOST: 'localhost',
        SMTP_PORT: '1025',
        SMTP_SECURE: 'false',
        SMTP_USER: 'test',
        SMTP_PASS: 'test',
        SMTP_FROM: 'Transbest <transbest@example.test>',
      }),
    );

    expect(unconfigured.isConfigured()).toBe(false);
    expect(configured.isConfigured()).toBe(true);
  });

  it('reports missing SMTP configuration instead of pretending delivery succeeded', async () => {
    const service = new SmtpMailService(new ConfigService({}));

    await expect(
      service.send({
        to: 'customer@example.test',
        subject: 'Quote',
        text: 'Quote details',
      }),
    ).rejects.toMatchObject({
      status: 503,
      message: expect.stringContaining('SMTP is not configured'),
    });
  });
});
