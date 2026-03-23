import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'bannaa-secret-key-change-in-production';

export interface AuthRequest extends Request {
    userId?: string;
    userEmail?: string;
    userRole?: string;
}

// ─── Required auth middleware ───────────────────────────────
export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
        res.status(401).json({ error: 'يرجى تسجيل الدخول' });
        return;
    }

    try {
        const decoded = jwt.verify(authHeader.split(' ')[1], JWT_SECRET) as {
            userId: string;
            email: string;
            role: string;
        };
        req.userId = decoded.userId;
        req.userEmail = decoded.email;
        req.userRole = decoded.role;
        next();
    } catch {
        res.status(401).json({ error: 'الرمز غير صالح أو منتهي الصلاحية' });
    }
}

// ─── Optional auth — sets user if token exists ──────────────
export function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
        try {
            const decoded = jwt.verify(authHeader.split(' ')[1], JWT_SECRET) as {
                userId: string;
                email: string;
                role: string;
            };
            req.userId = decoded.userId;
            req.userEmail = decoded.email;
            req.userRole = decoded.role;
        } catch {
            // Ignore invalid tokens for optional auth
        }
    }
    next();
}

// ─── Admin only middleware ───────────────────────────────────
export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
    if (req.userRole !== 'admin') {
        res.status(403).json({ error: 'صلاحيات المدير مطلوبة' });
        return;
    }
    next();
}
