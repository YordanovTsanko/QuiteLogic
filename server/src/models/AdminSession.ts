import { Schema, model, Types, type InferSchemaType } from 'mongoose';

/**
 * Server-side контролирана сесия. В cookie се пази само случаен токен;
 * в базата — неговият HMAC хеш, така изтичане на базата не дава валидни сесии.
 */
const adminSessionSchema = new Schema(
  {
    tokenHash: { type: String, required: true, unique: true },
    admin: { type: Types.ObjectId, ref: 'Admin', required: true, index: true },
    csrfToken: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    lastSeenAt: { type: Date, default: Date.now },
    ipAnon: { type: String },
    userAgent: { type: String, maxlength: 300 },
  },
  { timestamps: true },
);

// TTL индекс — изтеклите сесии се изтриват автоматично от MongoDB.
adminSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type AdminSessionAttrs = InferSchemaType<typeof adminSessionSchema>;
export const AdminSession = model('AdminSession', adminSessionSchema);
