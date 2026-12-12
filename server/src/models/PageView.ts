import { Schema, model, type InferSchemaType } from 'mongoose';
import { getEnv } from '../config/env.js';

/**
 * Анонимно посещение на страница. Не съдържа IP адрес, User-Agent или cookie идентификатори.
 * visitorId се записва само когато посетителят е дал съгласие за аналитични бисквитки.
 */
const pageViewSchema = new Schema(
  {
    path: { type: String, required: true, maxlength: 300 },
    pageType: {
      type: String,
      enum: ['home', 'service', 'project', 'blog', 'page', 'contact', 'legal', 'other'],
      default: 'page',
    },
    refSlug: { type: String, maxlength: 120 },
    isEntry: { type: Boolean, default: false },
    referrerHost: { type: String, maxlength: 200 },
    source: { type: String, enum: ['direct', 'search', 'social', 'referral', 'campaign', 'internal'] },
    utmSource: { type: String, maxlength: 100 },
    utmMedium: { type: String, maxlength: 100 },
    utmCampaign: { type: String, maxlength: 150 },
    device: { type: String, enum: ['desktop', 'mobile', 'tablet', 'unknown'], default: 'unknown' },
    visitorId: { type: String, maxlength: 64 },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);

pageViewSchema.index({ createdAt: 1 }, { expireAfterSeconds: getEnv().ANALYTICS_RETENTION_DAYS * 86_400 });
pageViewSchema.index({ pageType: 1, createdAt: -1 });
pageViewSchema.index({ path: 1, createdAt: -1 });

export type PageViewAttrs = InferSchemaType<typeof pageViewSchema>;
export const PageView = model('PageView', pageViewSchema);
