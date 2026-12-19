// social-scheduler customisation (see CUSTOMIZATIONS.md)
// SMTP sender configured from the admin area instead of environment variables
import nodemailer, { Transporter } from 'nodemailer';
import { EmailInterface } from '@gitroom/nestjs-libraries/emails/email.interface';
import { SmtpSettings } from '@gitroom/nestjs-libraries/custom/instance.settings.service';

let cachedKey = '';
let cachedTransport: Transporter | null = null;

const transportFor = (smtp: SmtpSettings) => {
  const key = JSON.stringify([
    smtp.host,
    smtp.port,
    smtp.secure,
    smtp.user,
    smtp.password,
  ]);
  if (!cachedTransport || key !== cachedKey) {
    cachedTransport = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      ...(smtp.user ? { auth: { user: smtp.user, pass: smtp.password } } : {}),
    });
    cachedKey = key;
  }
  return cachedTransport;
};

export class DbSmtpProvider implements EmailInterface {
  name = 'admin-smtp';
  validateEnvKeys: string[] = [];

  constructor(private smtp: SmtpSettings) {}

  async sendEmail(
    to: string,
    subject: string,
    html: string,
    emailFromName: string,
    emailFromAddress: string,
    replyTo?: string,
    headers?: Record<string, string>
  ) {
    return transportFor(this.smtp).sendMail({
      from: `${emailFromName} <${emailFromAddress}>`,
      to,
      subject,
      html,
      ...(replyTo ? { replyTo } : {}),
      ...(headers ? { headers } : {}),
    });
  }

  async verify() {
    return transportFor(this.smtp).verify();
  }
}
