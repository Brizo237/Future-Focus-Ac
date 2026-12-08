import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from './db.js';
import type { Role } from '@prisma/client';
export type AuthRequest = Request & { user?: { id: string; role: Role; status: string } };
export async function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
 const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
 if (!token) return res.status(401).json({ error: 'Authentication required' });
 try {
  const payload = jwt.verify(token, process.env.JWT_SECRET!) as { sub: string };
  const user = await prisma.user.findUnique({ where: { id: payload.sub }, select: { id:true, role:true, status:true } });
  if (!user || user.status !== 'ACTIVE') return res.status(403).json({ error: 'Account is not active' });
  req.user = user; next();
 } catch { return res.status(401).json({ error: 'Invalid or expired session' }); }
}
export const allow = (...roles: Role[]) => (req: AuthRequest, res: Response, next: NextFunction) => {
 if (!req.user || !roles.includes(req.user.role)) return res.status(403).json({ error: 'You do not have permission to perform this action' });
 next();
};
