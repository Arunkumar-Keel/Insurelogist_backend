import { Request } from 'express';
import { RequestIdUtil } from './request-id.util';

export const extractMeta = (req: Request) => {
  const user = (req as any)?.user ?? {};
  const userId =
    (user?.id !== undefined && user?.id !== null ? String(user.id) : null) ||
    (user?.user_id !== undefined && user?.user_id !== null ? String(user.user_id) : null) ||
    (user?.userId !== undefined && user?.userId !== null ? String(user.userId) : null) ||
    (user?.employee_id !== undefined && user?.employee_id !== null ? String(user.employee_id) : null) ||
    (user?.employeeId !== undefined && user?.employeeId !== null ? String(user.employeeId) : null) ||
    (user?.sub !== undefined && user?.sub !== null ? String(user.sub) : null) ||
    (req.headers?.['x-user-id'] as string) ||
    (req.headers?.['user-id'] as string) ||
    (req.headers?.['userid'] as string) ||
    'system';

  const username =
    user?.username ||
    user?.first_name ||
    user?.email ||
    (req.headers?.['x-user-name'] as string) ||
    'system';

  return {
    requestId: (req.headers?.['x-request-id'] as string) || RequestIdUtil.generate(),
    correlationId: (req.headers?.['x-correlation-id'] as string) || RequestIdUtil.generate(),
    ipAddress: (req.headers?.['x-forwarded-for'] as string) || req.socket?.remoteAddress || req.ip || 'unknown',
    userAgent: req.headers?.['user-agent'] as string,
    createdBy: userId,
    updatedBy: userId,
    authorization: (req.headers?.['authorization'] as string) || ((req as any)?.token ? `Bearer ${(req as any).token}` : undefined),
    username,
    user: {
      ...user,
      id: userId !== 'system' ? userId : null,
      role: user?.role_name ?? user?.user_type ?? null,     // e.g. "Employee", "Telecaller"
      roleName: user?.role_name ?? user?.user_type ?? null, // alias for clarity
    },
  };
};


