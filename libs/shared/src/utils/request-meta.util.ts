import { Request } from 'express';
import { RequestIdUtil } from './request-id.util';

export const extractMeta = (req: Request) => ({
  requestId: (req.headers['x-request-id'] as string) || RequestIdUtil.generate(),
  correlationId: (req.headers['x-correlation-id'] as string) || RequestIdUtil.generate(),
  ipAddress: (req.headers['x-forwarded-for'] as string) || req.socket?.remoteAddress || req.ip || 'unknown',
  userAgent: req.headers['user-agent'] as string,
  createdBy: req.headers['x-user-id'] as string || (req as any).user?.id || 'system',
  updatedBy: req.headers['x-user-id'] as string || (req as any).user?.id || 'system',
  authorization: (req.headers['authorization'] as string) || undefined,
  username:req.headers['x-user-name'] as string || (req as any).user?.username || 'system',

});
