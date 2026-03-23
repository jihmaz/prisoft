import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../db/database';
import { v4 as uuid } from 'uuid';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'bannaa-secret-key-change-in-production';
const JWT_EXPIRES = '7d';

// ─── Prepared statements ────────────────────────────────────
const insertUser = db.prepare(`INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)`);
const findByEmail = db.prepare(`SELECT * FROM users WHERE email = ?`);
const findById = db.prepare(`SELECT id, name, email, role, avatar, created_at FROM users WHERE id = ?`);
const updateUser = db.prepare(`UPDATE users SET name = ?, avatar = ?, updated_at = datetime('now') WHERE id = ?`);
const updatePassword = db.prepare(`UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?`);
const countUsers = db.prepare(`SELECT COUNT(*) as count FROM users`);

// ─── POST /register ─────────────────────────────────────────
router.post('/register', async (req: Request, res: Response) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        res.status(400).json({ error: 'يرجى تعبئة جميع الحقول' });
        return;
    }
    if (password.length < 6) {
        res.status(400).json({ error: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' });
        return;
    }

    const existing = findByEmail.get(email.toLowerCase().trim());
    if (existing) {
        res.status(409).json({ error: 'البريد الإلكتروني مسجل مسبقاً' });
        return;
    }

    try {
        const id = uuid();
        const salt = await bcrypt.genSalt(12);
        const passwordHash = await bcrypt.hash(password, salt);
        const userCount = (countUsers.get() as { count: number }).count;
        const role = userCount === 0 ? 'admin' : 'user';

        insertUser.run(id, name, email.toLowerCase().trim(), passwordHash, role);

        const token = jwt.sign({ userId: id, email, role }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
        const user = findById.get(id);

        res.status(201).json({ token, user });
    } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'خطأ في التسجيل' });
    }
});

// ─── POST /login ────────────────────────────────────────────
router.post('/login', async (req: Request, res: Response) => {
    const { email, password } = req.body;

    if (!email || !password) {
        res.status(400).json({ error: 'يرجى إدخال البريد وكلمة المرور' });
        return;
    }

    const user = findByEmail.get(email.toLowerCase().trim()) as { id: string; name: string; email: string; password_hash: string; role: string; avatar: string; created_at: string } | undefined;
    if (!user) {
        res.status(401).json({ error: 'البريد أو كلمة المرور غير صحيحة' });
        return;
    }

    try {
        const valid = await bcrypt.compare(password, user.password_hash);
        if (!valid) {
            res.status(401).json({ error: 'البريد أو كلمة المرور غير صحيحة' });
            return;
        }

        const token = jwt.sign({ userId: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES });

        res.json({
            token,
            user: { id: user.id, name: user.name, email: user.email, role: user.role, avatar: user.avatar, createdAt: user.created_at },
        });
    } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'خطأ في الدخول' });
    }
});

// ─── GET /me ────────────────────────────────────────────────
router.get('/me', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
        res.status(401).json({ error: 'غير مصرح' });
        return;
    }

    try {
        const decoded = jwt.verify(authHeader.split(' ')[1], JWT_SECRET) as { userId: string };
        const user = findById.get(decoded.userId);
        if (!user) { res.status(401).json({ error: 'المستخدم غير موجود' }); return; }
        res.json(user);
    } catch {
        res.status(401).json({ error: 'الرمز غير صالح' });
    }
});

// ─── PUT /profile ───────────────────────────────────────────
router.put('/profile', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
        res.status(401).json({ error: 'غير مصرح' });
        return;
    }

    try {
        const decoded = jwt.verify(authHeader.split(' ')[1], JWT_SECRET) as { userId: string };
        const user = findByEmail.get(decoded.userId) as any;
        if (!user) { res.status(401).json({ error: 'المستخدم غير موجود' }); return; }

        const { name, avatar, currentPassword, newPassword } = req.body;

        if (name || avatar) {
            updateUser.run(name || user.name, avatar || user.avatar, decoded.userId);
        }

        if (currentPassword && newPassword) {
            const valid = await bcrypt.compare(currentPassword, user.password_hash);
            if (!valid) { res.status(400).json({ error: 'كلمة المرور الحالية غير صحيحة' }); return; }
            const hash = await bcrypt.hash(newPassword, await bcrypt.genSalt(12));
            updatePassword.run(hash, decoded.userId);
        }

        const updated = findById.get(decoded.userId);
        res.json(updated);
    } catch {
        res.status(401).json({ error: 'الرمز غير صالح' });
    }
});

// ─── GET /users ─────────────────────────────────────────────
router.get('/users', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
        res.status(401).json({ error: 'غير مصرح' });
        return;
    }

    try {
        const users = db.prepare(`SELECT id, name, email, role FROM users`).all();
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: 'فشل جلب المستخدمين' });
    }
});

export { router as authRoutes };
