import { Schema, model, Types, type InferSchemaType } from 'mongoose';
import { getEnv } from '../config/env.js';

const auditLogSchema = new Schema(
  {
    admin: { type: Types.ObjectId, ref: 'Admin' },
    adminEmail: { type: String, maxlength: 254 },
    action: { type: String, required: true, maxlength: 60 },
    entity: { type: String, maxlength: 40 },
    entityId: { type: String, maxlength: 40 },
    summary: { type: String, maxlength: 300 },
    ipAnon: { type: String, maxlength: 60 },
    success: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);

auditLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: getEnv().AUDIT_LOG_RETENTION_DAYS * 86_400 });
auditLogSchema.index({ action: 1, createdAt: -1 });

export type AuditLogAttrs = InferSchemaType<typeof auditLogSchema>;
export const AuditLog = model('AuditLog', auditLogSchema);
