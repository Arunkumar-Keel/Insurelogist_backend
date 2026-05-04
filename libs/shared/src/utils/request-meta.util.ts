import { Request } from 'express';
import { RequestIdUtil } from './request-id.util';

export const extractMeta = (req: Request) => {
  const user = (req as any).user ?? {};
  return {
    requestId: (req.headers['x-request-id'] as string) || RequestIdUtil.generate(),
    correlationId: (req.headers['x-correlation-id'] as string) || RequestIdUtil.generate(),
    ipAddress: (req.headers['x-forwarded-for'] as string) || req.socket?.remoteAddress || req.ip || 'unknown',
    userAgent: req.headers['user-agent'] as string,
    createdBy: req.headers['x-user-id'] as string || user?.id?.toString() || 'system',
    updatedBy: req.headers['x-user-id'] as string || user?.id?.toString() || 'system',
    authorization: (req.headers['authorization'] as string) || undefined,
    username: req.headers['x-user-name'] as string || user?.username || user?.first_name || 'system',
    user: {
      id: user?.id?.toString() ?? null,
      role: user?.role_name ?? null,     // e.g. "Telecaller", "Cluster Manager"
      roleName: user?.role_name ?? null, // alias for clarity
      ...user,
    },
  };
};

