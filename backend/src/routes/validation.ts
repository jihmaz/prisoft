import { Router, Request, Response } from 'express';
import { z, ZodError } from 'zod';
import { requireAuth } from '../middleware/auth';

const router = Router();
router.use(requireAuth as any);

// ─── Built-in validation schemas ────────────────────────────
const ruleBuilders: Record<string, (config: any) => z.ZodTypeAny> = {
    required: () => z.string().min(1, 'هذا الحقل مطلوب'),
    email: () => z.string().email('يرجى إدخال بريد إلكتروني صحيح'),
    minLength: (c) => z.string().min(c.value, `الحد الأدنى ${c.value} أحرف`),
    maxLength: (c) => z.string().max(c.value, `الحد الأقصى ${c.value} أحرف`),
    min: (c) => z.number().min(c.value, `القيمة الدنيا ${c.value}`),
    max: (c) => z.number().max(c.value, `القيمة القصوى ${c.value}`),
    regex: (c) => z.string().regex(new RegExp(c.pattern), c.message || 'القيمة غير صالحة'),
    containsNumber: () => z.string().regex(/\d/, 'يجب أن يحتوي على رقم واحد على الأقل'),
    containsUppercase: () => z.string().regex(/[A-Z]/, 'يجب أن يحتوي على حرف كبير'),
    url: () => z.string().url('يرجى إدخال رابط صحيح'),
};

// ─── POST /api/validation/validate ──────────────────────────
router.post('/validate', (req: Request, res: Response) => {
    const { fields, data } = req.body;

    // fields: [{ id, rules: [{ type, config?, message? }] }]
    // data: { [fieldId]: value }

    const errors: Record<string, string[]> = {};

    if (!fields || !data) {
        res.status(400).json({ error: 'يجب إرسال fields و data' });
        return;
    }

    for (const field of fields) {
        const value = data[field.id];
        const fieldErrors: string[] = [];

        for (const rule of field.rules || []) {
            const builder = ruleBuilders[rule.type];
            if (!builder) continue;

            try {
                const schema = builder(rule.config || {});
                schema.parse(value);
            } catch (e) {
                if (e instanceof ZodError) {
                    const msg = rule.message || e.errors[0]?.message || 'قيمة غير صالحة';
                    fieldErrors.push(msg);
                }
            }
        }

        if (fieldErrors.length > 0) {
            errors[field.id] = fieldErrors;
        }
    }

    const isValid = Object.keys(errors).length === 0;
    res.json({ valid: isValid, errors });
});

// ─── GET available rules (for frontend UI) ──────────────────
router.get('/rules', (_req: Request, res: Response) => {
    res.json({
        rules: [
            { type: 'required', label: 'حقل مطلوب', labelEn: 'Required', hasConfig: false },
            { type: 'email', label: 'بريد إلكتروني', labelEn: 'Email', hasConfig: false },
            { type: 'minLength', label: 'الحد الأدنى للأحرف', labelEn: 'Min Length', hasConfig: true, configFields: ['value'] },
            { type: 'maxLength', label: 'الحد الأقصى للأحرف', labelEn: 'Max Length', hasConfig: true, configFields: ['value'] },
            { type: 'min', label: 'أقل قيمة رقمية', labelEn: 'Min Number', hasConfig: true, configFields: ['value'] },
            { type: 'max', label: 'أعلى قيمة رقمية', labelEn: 'Max Number', hasConfig: true, configFields: ['value'] },
            { type: 'regex', label: 'تعبير منطقي (Regex)', labelEn: 'Regex', hasConfig: true, configFields: ['pattern', 'message'] },
            { type: 'containsNumber', label: 'يحتوي على رقم', labelEn: 'Contains Number', hasConfig: false },
            { type: 'containsUppercase', label: 'يحتوي على حرف كبير', labelEn: 'Contains Uppercase', hasConfig: false },
            { type: 'url', label: 'رابط صحيح', labelEn: 'Valid URL', hasConfig: false },
        ],
    });
});

export { router as validationRoutes };
