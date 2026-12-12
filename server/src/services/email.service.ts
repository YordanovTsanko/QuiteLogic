import nodemailer, { type Transporter } from 'nodemailer';
import { getEnv, isSmtpConfigured } from '../config/env.js';
import { logger } from '../config/logger.js';
import { BUDGET_LABELS, PROJECT_TYPE_LABELS, TIMELINE_LABELS, type QuoteAttrs } from '../models/Quote.js';
import { escapeHtml } from '../utils/html.js';
import { getSettings } from './settings.service.js';

let transporter: Transporter | undefined;

function getTransporter(): Transporter | undefined {
  const env = getEnv();
  if (!isSmtpConfigured(env)) return undefined;
  transporter ??= nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  return transporter;
}

export function emailEnabled(): boolean {
  return Boolean(getTransporter());
}

function layout(title: string, inner: string, companyName: string): string {
  return `<!doctype html><html lang="bg"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;background:#0b0a1a;font-family:Manrope,Segoe UI,Arial,sans-serif;color:#e8e6f5">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0b0a1a;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#15122e;border-radius:16px;overflow:hidden;border:1px solid #2d2560">
<tr><td style="background:linear-gradient(135deg,#7c3aed,#3b82f6);padding:24px 28px;font-size:20px;font-weight:700;color:#fff">${escapeHtml(companyName)}</td></tr>
<tr><td style="padding:28px">${inner}</td></tr>
<tr><td style="padding:18px 28px;font-size:12px;color:#9a95b8;border-top:1px solid #2d2560">Това съобщение е генерирано автоматично.</td></tr>
</table></td></tr></table></body></html>`;
}

function row(label: string, value: string | undefined | null): string {
  if (!value) return '';
  return `<tr><td style="padding:8px 0;color:#9a95b8;width:180px;vertical-align:top">${escapeHtml(label)}</td><td style="padding:8px 0;color:#fff">${escapeHtml(value)}</td></tr>`;
}

type QuoteForEmail = Pick<
  QuoteAttrs,
  'name' | 'email' | 'phone' | 'company' | 'projectType' | 'budget' | 'timeline' | 'message'
> & {
  _id: { toString(): string };
  createdAt?: Date;
};

export async function sendQuoteNotification(quote: QuoteForEmail): Promise<void> {
  const env = getEnv();
  const t = getTransporter();
  if (!t) throw new Error('SMTP не е конфигуриран');
  const settings = await getSettings();
  const to = env.NOTIFICATION_EMAIL ?? settings.company.email ?? env.SMTP_FROM_EMAIL;
  if (!to) throw new Error('Няма адрес за известия (NOTIFICATION_EMAIL / COMPANY_EMAIL)');

  const adminUrl = `${settings.appUrl}/admin/quotes/${quote._id.toString()}`;
  const inner = `<h1 style="margin:0 0 16px;font-size:22px;color:#fff">Ново запитване за проект</h1>
<table role="presentation" width="100%" style="font-size:14px;border-collapse:collapse">
${row('Име', quote.name)}${row('Имейл', quote.email)}${row('Телефон', quote.phone)}${row('Фирма', quote.company)}
${row('Вид проект', PROJECT_TYPE_LABELS[quote.projectType as keyof typeof PROJECT_TYPE_LABELS])}
${row('Бюджет', quote.budget ? BUDGET_LABELS[quote.budget as keyof typeof BUDGET_LABELS] : undefined)}
${row('Срок', quote.timeline ? TIMELINE_LABELS[quote.timeline as keyof typeof TIMELINE_LABELS] : undefined)}
</table>
<h2 style="font-size:16px;margin:20px 0 8px;color:#fff">Описание</h2>
<div style="white-space:pre-wrap;background:#0f0c24;border-radius:12px;padding:16px;font-size:14px;line-height:1.6">${escapeHtml(quote.message)}</div>
<p style="margin:24px 0 0"><a href="${escapeHtml(adminUrl)}" style="display:inline-block;background:#7c3aed;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:600">Отвори в администрацията</a></p>`;

  await t.sendMail({
    from: { name: env.SMTP_FROM_NAME ?? settings.company.name, address: env.SMTP_FROM_EMAIL as string },
    to,
    replyTo: { name: quote.name, address: quote.email },
    subject: `Ново запитване: ${PROJECT_TYPE_LABELS[quote.projectType as keyof typeof PROJECT_TYPE_LABELS]} — ${quote.name}`,
    html: layout('Ново запитване', inner, settings.company.name),
    text: `Ново запитване от ${quote.name} <${quote.email}>\n\n${quote.message}\n\n${adminUrl}`,
  });
}

export async function sendClientConfirmation(quote: QuoteForEmail): Promise<void> {
  const env = getEnv();
  const t = getTransporter();
  if (!t || !env.SEND_CLIENT_CONFIRMATION) return;
  const settings = await getSettings();
  const inner = `<h1 style="margin:0 0 16px;font-size:22px;color:#fff">Благодарим за запитването, ${escapeHtml(quote.name)}!</h1>
<p style="font-size:15px;line-height:1.7;margin:0 0 12px">Получихме информацията за вашия проект. Ще я прегледаме и ще се свържем с вас в рамките на работния ден.</p>
<p style="font-size:15px;line-height:1.7;margin:0">Ако искате да добавите подробности, просто отговорете на този имейл.</p>`;
  await t.sendMail({
    from: { name: env.SMTP_FROM_NAME ?? settings.company.name, address: env.SMTP_FROM_EMAIL as string },
    to: quote.email,
    replyTo: settings.company.email,
    subject: `Получихме вашето запитване — ${settings.company.name}`,
    html: layout('Потвърждение', inner, settings.company.name),
    text: `Здравейте, ${quote.name}! Получихме вашето запитване и ще се свържем с вас скоро.`,
  });
}

export async function verifySmtp(): Promise<boolean> {
  const t = getTransporter();
  if (!t) return false;
  try {
    await t.verify();
    return true;
  } catch (err) {
    logger.warn({ err: (err as Error).message }, 'SMTP проверката е неуспешна');
    return false;
  }
}
