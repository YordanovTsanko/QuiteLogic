import { Schema, model, Types, type InferSchemaType } from 'mongoose';

export const QUOTE_STATUSES = [
  'new',
  'reviewed',
  'in_communication',
  'offer_sent',
  'won',
  'lost',
  'archived',
] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  new: 'Ново',
  reviewed: 'Прегледано',
  in_communication: 'В процес на комуникация',
  offer_sent: 'Изпратена оферта',
  won: 'Спечелен проект',
  lost: 'Отказан проект',
  archived: 'Архивирано',
};

export const PROJECT_TYPES = [
  'website',
  'ecommerce',
  'custom_software',
  'web_app',
  'crm',
  'booking',
  'mobile_app',
  'automation',
  'support',
  'other',
] as const;

export const PROJECT_TYPE_LABELS: Record<(typeof PROJECT_TYPES)[number], string> = {
  website: 'Корпоративен уебсайт',
  ecommerce: 'Онлайн магазин',
  custom_software: 'Персонализиран софтуер',
  web_app: 'Уеб приложение',
  crm: 'CRM / бизнес система',
  booking: 'Система за резервации',
  mobile_app: 'Мобилно приложение',
  automation: 'Автоматизации и интеграции',
  support: 'Поддръжка на съществуващ проект',
  other: 'Друго',
};

export const BUDGETS = [
  'unknown',
  'under_2500',
  '2500_5000',
  '5000_10000',
  '10000_25000',
  'over_25000',
] as const;
export const BUDGET_LABELS: Record<(typeof BUDGETS)[number], string> = {
  unknown: 'Все още не знам',
  under_2500: 'До 2 500 €',
  '2500_5000': '2 500 – 5 000 €',
  '5000_10000': '5 000 – 10 000 €',
  '10000_25000': '10 000 – 25 000 €',
  over_25000: 'Над 25 000 €',
};

export const TIMELINES = ['asap', '1_month', '1_3_months', '3_6_months', 'flexible'] as const;
export const TIMELINE_LABELS: Record<(typeof TIMELINES)[number], string> = {
  asap: 'Възможно най-скоро',
  '1_month': 'До 1 месец',
  '1_3_months': '1 – 3 месеца',
  '3_6_months': '3 – 6 месеца',
  flexible: 'Гъвкав срок',
};

const noteSchema = new Schema(
  {
    text: { type: String, required: true, maxlength: 4000 },
    authorName: { type: String, maxlength: 120 },
    author: { type: Types.ObjectId, ref: 'Admin' },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

const quoteSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    phone: { type: String, trim: true, maxlength: 40 },
    company: { type: String, trim: true, maxlength: 160 },
    projectType: { type: String, enum: PROJECT_TYPES, required: true },
    budget: { type: String, enum: BUDGETS },
    timeline: { type: String, enum: TIMELINES },
    message: { type: String, required: true, maxlength: 5000 },
    consent: {
      accepted: { type: Boolean, required: true },
      acceptedAt: { type: Date, required: true },
      policyVersion: { type: String, maxlength: 20 },
    },
    status: { type: String, enum: QUOTE_STATUSES, default: 'new', index: true },
    isRead: { type: Boolean, default: false, index: true },
    archivedAt: { type: Date },
    notes: { type: [noteSchema], default: [] },
    source: {
      landingPath: { type: String, maxlength: 300 },
      referrerHost: { type: String, maxlength: 200 },
      utmSource: { type: String, maxlength: 100 },
      utmMedium: { type: String, maxlength: 100 },
      utmCampaign: { type: String, maxlength: 150 },
    },
    notification: {
      status: {
        type: String,
        enum: ['pending', 'sent', 'failed', 'skipped'],
        default: 'pending',
        index: true,
      },
      attempts: { type: Number, default: 0 },
      lastError: { type: String, maxlength: 500 },
      sentAt: { type: Date },
    },
  },
  { timestamps: true },
);

quoteSchema.index({ createdAt: -1 });
quoteSchema.index({ status: 1, createdAt: -1 });
quoteSchema.index(
  { name: 'text', email: 'text', company: 'text', message: 'text' },
  { default_language: 'none' },
);

export type QuoteAttrs = InferSchemaType<typeof quoteSchema>;
export const Quote = model('Quote', quoteSchema);
