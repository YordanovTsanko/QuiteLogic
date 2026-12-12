import type { Types } from 'mongoose';
import { logger } from '../config/logger.js';
import { Quote } from '../models/Quote.js';
import { emailEnabled, sendClientConfirmation, sendQuoteNotification } from './email.service.js';

const MAX_ATTEMPTS = 5;

/**
 * Изпраща известие за вече ЗАПИСАНО запитване. Грешка в имейл услугата само се отбелязва —
 * запитването остава в базата и известието се опитва повторно от фоновата задача.
 */
export async function notifyAboutQuote(
  quoteId: Types.ObjectId | string,
  opts: { confirmClient?: boolean } = {},
): Promise<void> {
  const quote = await Quote.findById(quoteId);
  if (!quote) return;

  if (!emailEnabled()) {
    if (quote.notification?.status !== 'skipped') {
      quote.set('notification.status', 'skipped');
      await quote.save();
    }
    return;
  }

  try {
    await sendQuoteNotification(quote);
    quote.set('notification.status', 'sent');
    quote.set('notification.sentAt', new Date());
    quote.set('notification.lastError', undefined);
  } catch (err) {
    const message = (err as Error).message.slice(0, 500);
    logger.error({ quoteId: quote.id, err: message }, 'Неуспешно изпращане на известие за запитване');
    quote.set('notification.status', 'failed');
    quote.set('notification.lastError', message);
  } finally {
    quote.set('notification.attempts', (quote.notification?.attempts ?? 0) + 1);
    await quote.save();
  }

  if (opts.confirmClient) {
    try {
      await sendClientConfirmation(quote);
    } catch (err) {
      logger.warn({ quoteId: quote.id, err: (err as Error).message }, 'Неуспешно потвърждение към клиента');
    }
  }
}

/** Повторен опит за неуспешните известия (извиква се периодично). */
export async function retryFailedNotifications(): Promise<number> {
  if (!emailEnabled()) return 0;
  const pending = await Quote.find({
    'notification.status': { $in: ['failed', 'pending'] },
    'notification.attempts': { $lt: MAX_ATTEMPTS },
    createdAt: { $gte: new Date(Date.now() - 7 * 86_400_000), $lte: new Date(Date.now() - 60_000) },
  })
    .select('_id')
    .limit(20)
    .lean();
  for (const q of pending) await notifyAboutQuote(q._id);
  return pending.length;
}
