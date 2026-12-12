import type { Request, Response } from 'express';
import type { SortOrder } from 'mongoose';
import { logger } from '../config/logger.js';
import { AnalyticsEvent } from '../models/AnalyticsEvent.js';
import {
  BUDGET_LABELS,
  PROJECT_TYPE_LABELS,
  Quote,
  QUOTE_STATUS_LABELS,
  TIMELINE_LABELS,
  type QuoteStatus,
} from '../models/Quote.js';
import { audit } from '../services/audit.service.js';
import { verifyCaptcha } from '../services/captcha.service.js';
import { notifyAboutQuote } from '../services/quote.service.js';
import { csvEscape } from '../utils/html.js';
import { AppError } from '../utils/errors.js';
import { detectDevice, referrerHost } from '../utils/request-info.js';
import type { CreateQuoteInput } from '../validators/quote.validator.js';
import { getEnv } from '../config/env.js';

const MIN_FILL_MS = 3000;

/** Публичен endpoint за изпращане на запитване. */
export async function createQuote(req: Request, res: Response) {
  const input = req.body as CreateQuoteInput;

  // Honeypot или твърде бързо попълване → тихо „приемаме“, без да записваме (не издаваме защитата на бота).
  if (
    (input.website && input.website.trim() !== '') ||
    (input.elapsedMs !== undefined && input.elapsedMs < MIN_FILL_MS)
  ) {
    logger.info({ reason: input.website ? 'honeypot' : 'too_fast' }, 'Блокирано спам запитване');
    res.status(201).json({ ok: true });
    return;
  }

  if (!(await verifyCaptcha(input.captchaToken, req.ip))) {
    throw AppError.badRequest('Проверката за сигурност (CAPTCHA) не е преминала. Моля, опитайте отново.', {
      fields: { captchaToken: 'Потвърдете, че не сте робот.' },
    });
  }

  const quote = await Quote.create({
    name: input.name,
    email: input.email,
    phone: input.phone || undefined,
    company: input.company || undefined,
    projectType: input.projectType,
    budget: input.budget || undefined,
    timeline: input.timeline || undefined,
    message: input.message,
    consent: {
      accepted: true,
      acceptedAt: new Date(),
      policyVersion: String(getEnv().COOKIE_CONSENT_VERSION),
    },
    source: {
      landingPath: input.source?.landingPath?.slice(0, 300),
      referrerHost: referrerHost(input.source?.referrer),
      utmSource: input.source?.utmSource,
      utmMedium: input.source?.utmMedium,
      utmCampaign: input.source?.utmCampaign,
    },
  });

  // Събитие за конверсия — без лични данни.
  const device = detectDevice(req.get('user-agent'));
  AnalyticsEvent.create({
    name: 'quote_submit',
    label: input.projectType,
    path: '/contact',
    device: device === 'bot' ? 'unknown' : device,
  }).catch((err: Error) => logger.warn({ err: err.message }, 'Неуспешен запис на събитие'));

  // Известието се изпраща асинхронно след записа — грешка в SMTP не засяга запитването.
  void notifyAboutQuote(quote._id, { confirmClient: true }).catch((err: Error) =>
    logger.error({ err: err.message }, 'Грешка при известяване'),
  );

  res.status(201).json({ ok: true, id: quote.id });
}

const SORTS: Record<string, Record<string, SortOrder>> = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  name: { name: 1, createdAt: -1 },
  status: { status: 1, createdAt: -1 },
};

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildFilter(q: { status?: string; unread?: string; q?: string; projectType?: string }) {
  const filter: Record<string, unknown> = {};
  if (q.status === 'active') filter.status = { $ne: 'archived' };
  else if (q.status && q.status !== 'all') filter.status = q.status;
  if (q.unread === 'true') filter.isRead = false;
  if (q.projectType) filter.projectType = q.projectType;
  if (q.q) {
    const rx = new RegExp(escapeRegex(q.q), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { company: rx }, { phone: rx }, { message: rx }];
  }
  return filter;
}

export async function listQuotes(req: Request, res: Response) {
  const q = req.query as unknown as {
    page: number;
    limit: number;
    status: string;
    unread?: string;
    q?: string;
    sort: string;
    projectType?: string;
  };
  const filter = buildFilter(q);
  const [items, total] = await Promise.all([
    Quote.find(filter)
      .sort(SORTS[q.sort] ?? SORTS.newest)
      .skip((q.page - 1) * q.limit)
      .limit(q.limit)
      .select('-notes -__v')
      .lean(),
    Quote.countDocuments(filter),
  ]);
  res.json({ items, total, page: q.page, limit: q.limit, pages: Math.max(1, Math.ceil(total / q.limit)) });
}

export async function getQuote(req: Request, res: Response) {
  const quote = await Quote.findById(req.params.id).lean();
  if (!quote) throw AppError.notFound('Запитването не е намерено.');
  res.json(quote);
}

export async function updateQuote(req: Request, res: Response) {
  const { status, isRead } = req.body as { status?: QuoteStatus; isRead?: boolean };
  const quote = await Quote.findById(req.params.id);
  if (!quote) throw AppError.notFound('Запитването не е намерено.');
  const changes: string[] = [];
  if (status && status !== quote.status) {
    changes.push(
      `статус: ${QUOTE_STATUS_LABELS[quote.status as QuoteStatus]} → ${QUOTE_STATUS_LABELS[status]}`,
    );
    quote.status = status;
    quote.archivedAt = status === 'archived' ? new Date() : undefined;
    if (status !== 'new') quote.isRead = true;
  }
  if (typeof isRead === 'boolean' && isRead !== quote.isRead) {
    changes.push(isRead ? 'маркирано като прочетено' : 'маркирано като непрочетено');
    quote.isRead = isRead;
    if (!isRead && quote.status === 'reviewed') quote.status = 'new';
    if (isRead && quote.status === 'new') quote.status = 'reviewed';
  }
  await quote.save();
  if (changes.length)
    await audit(req, {
      action: 'quote.update',
      entity: 'quote',
      entityId: quote.id,
      summary: changes.join('; '),
    });
  res.json(quote.toObject());
}

export async function addNote(req: Request, res: Response) {
  const quote = await Quote.findById(req.params.id);
  if (!quote) throw AppError.notFound('Запитването не е намерено.');
  quote.notes.push({
    text: (req.body as { text: string }).text,
    author: req.admin?._id,
    authorName: req.admin?.name,
  });
  await quote.save();
  await audit(req, { action: 'quote.note', entity: 'quote', entityId: quote.id });
  res.status(201).json(quote.toObject());
}

export async function deleteNote(req: Request, res: Response) {
  const quote = await Quote.findById(req.params.id);
  if (!quote) throw AppError.notFound('Запитването не е намерено.');
  const before = quote.notes.length;
  quote.notes.pull({ _id: req.params.noteId });
  if (quote.notes.length === before) throw AppError.notFound('Бележката не е намерена.');
  await quote.save();
  await audit(req, { action: 'quote.note_delete', entity: 'quote', entityId: quote.id });
  res.json(quote.toObject());
}

export async function deleteQuote(req: Request, res: Response) {
  const quote = await Quote.findByIdAndDelete(req.params.id);
  if (!quote) throw AppError.notFound('Запитването не е намерено.');
  await audit(req, {
    action: 'quote.delete',
    entity: 'quote',
    entityId: String(quote._id),
    summary: `Изтрито запитване от ${quote.createdAt?.toISOString().slice(0, 10)}`,
  });
  res.status(204).end();
}

export async function exportQuotesCsv(req: Request, res: Response) {
  const { status } = req.query as unknown as { status: string };
  const filter = buildFilter({ status });
  const quotes = await Quote.find(filter).sort({ createdAt: -1 }).limit(10_000).lean();
  const header = [
    'Дата',
    'Статус',
    'Име',
    'Имейл',
    'Телефон',
    'Фирма',
    'Вид проект',
    'Бюджет',
    'Срок',
    'Описание',
    'Прочетено',
    'Бележки',
  ];
  const lines = quotes.map((q) =>
    [
      q.createdAt ? new Date(q.createdAt).toLocaleString('bg-BG', { timeZone: 'Europe/Sofia' }) : '',
      QUOTE_STATUS_LABELS[q.status as QuoteStatus],
      q.name,
      q.email,
      q.phone,
      q.company,
      PROJECT_TYPE_LABELS[q.projectType as keyof typeof PROJECT_TYPE_LABELS],
      q.budget ? BUDGET_LABELS[q.budget as keyof typeof BUDGET_LABELS] : '',
      q.timeline ? TIMELINE_LABELS[q.timeline as keyof typeof TIMELINE_LABELS] : '',
      q.message,
      q.isRead ? 'да' : 'не',
      (q.notes ?? []).map((n) => n.text).join(' | '),
    ]
      .map(csvEscape)
      .join(','),
  );
  await audit(req, { action: 'quote.export', summary: `CSV износ: ${quotes.length} записа` });
  const stamp = new Date().toISOString().slice(0, 10);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="zapitvaniya-${stamp}.csv"`);
  res.setHeader('Cache-Control', 'no-store');
  // BOM — за правилно показване на кирилица в Excel.
  res.send(`\uFEFF${[header.join(','), ...lines].join('\r\n')}`);
}

export async function retryNotification(req: Request, res: Response) {
  const quote = await Quote.findById(req.params.id).select('_id');
  if (!quote) throw AppError.notFound('Запитването не е намерено.');
  await notifyAboutQuote(quote._id);
  const updated = await Quote.findById(quote._id).lean();
  res.json(updated);
}
