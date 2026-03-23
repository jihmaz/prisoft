import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { projectRoutes } from './routes/projects';
import { queryRoutes } from './routes/queries';
import { validationRoutes } from './routes/validation';
import { aiRoutes } from './routes/ai';
import { dataSourceRoutes } from './routes/datasources';
import { authRoutes } from './routes/auth';
import { builtinDbRoutes } from './routes/builtin-db';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// ─── Middleware ──────────────────────────────────────────────
app.use(cors({
    origin: true,
    credentials: true,
}));
app.use(express.json({ limit: '10mb' }));

// ─── Health check ───────────────────────────────────────────
app.get('/api/health', (_req, res) => {
    res.json({
        status: 'ok',
        platform: 'بنّاء',
        version: '0.1.0',
        timestamp: new Date().toISOString(),
    });
});

// ─── Routes ─────────────────────────────────────────────────
app.use('/api/projects', projectRoutes);
app.use('/api/queries', queryRoutes);
app.use('/api/validation', validationRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/datasources', dataSourceRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/builtin', builtinDbRoutes);

// ─── Global Error Handler ───────────────────────────────────
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('❌ Error:', err.message);
    res.status(500).json({ error: err.message || 'خطأ داخلي في الخادم' });
});

// ─── Start ──────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'test') {
    app.listen(PORT, () => {
        console.log(`🚀 بنّاء API running on http://localhost:${PORT}`);
        console.log(`📊 Health: http://localhost:${PORT}/api/health`);
    });
}

export default app;
