import type { Types } from 'mongoose';

declare global {
  namespace Express {
    interface Request {
      admin?: {
        id: string;
        _id: Types.ObjectId;
        name: string;
        email: string;
        role: string;
      };
      adminSession?: {
        id: string;
        csrfToken: string;
      };
    }
  }
}

export {};
