import { Schema, model, type InferSchemaType } from 'mongoose';
import { getEnv } from '../config/env.js';

export const ANALYTICS_EVENTS = [
  'cta_click',
  'quote_submit',
  'phone_click',
  'email_click',
  'project_open',
  'service_open',
] as const;

const analyticsEventSchema = new Schema(
  {
    name: { type: String, enum: ANALYTICS_EVENTS, required: true },
    label: { type: String, maxlength: 120 },
    path: { type: String, maxlength: 300 },
    device: { type: String, enum: ['desktop', 'mobile', 'tablet', 'unknown'], default: 'unknown' },
    visitorId: { type: String, maxlength: 64 },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);

analyticsEventSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: getEnv().ANALYTICS_RETENTION_DAYS * 86_400 },
);
analyticsEventSchema.index({ name: 1, createdAt: -1 });

export type AnalyticsEventAttrs = InferSchemaType<typeof analyticsEventSchema>;
export const AnalyticsEvent = model('AnalyticsEvent', analyticsEventSchema);
