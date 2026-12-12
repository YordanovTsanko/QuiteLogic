import type { Request } from 'express';
import { logger } from '../config/logger.js';
import { AuditLog } from '../models/AuditLog.js';
import { anonymizeIp } from '../utils/privacy.js';

interface AuditInput {
  action: string;
  entity?: string;
  entityId?: string;
  summary?: string;
  success?: boolean;
  adminEmail?: string;
}

/** Записва важно административно действие. Грешка при запис не прекъсва основната операция. */
export async function audit(req: Request, input: AuditInput): Promise<void> {
  try {
    await AuditLog.create({
      admin: req.admin?._id,
      adminEmail: input.adminEmail ?? req.admin?.email,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId,
      summary: input.summary?.slice(0, 300),
      success: input.success ?? true,
      ipAnon: anonymizeIp(req.ip),
    });
  } catch (err) {
    logger.warn({ err: (err as Error).message, action: input.action }, 'Audit log записът е неуспешен');
  }
}
