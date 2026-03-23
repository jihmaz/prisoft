import { Router, Response, Request } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import mainDb from '../db/database';
import fetch from 'node-fetch';
import { HttpsProxyAgent } from 'https-proxy-agent';
import { getPoolForDataSource } from './datasources';

const router = Router();
router.use(requireAuth as any);

// ─── POST /api/ai/generate-sql ──────────────────────────────
// Uses Gemini to convert natural language → SQL
router.post('/generate-sql', async (req: AuthRequest, res: Response) => {
    const { prompt, tables, dataSourceId } = req.body;

    if (!prompt) {
        res.status(400).json({ error: 'يجب إرسال وصف الاستعلام (prompt)' });
        return;
    }

    if (dataSourceId) {
        const ds = mainDb.prepare(`SELECT id FROM datasources WHERE id = ? AND user_id = ?`).get(dataSourceId, req.userId);
        if (!ds) {
            res.status(403).json({ error: 'غير مصرح للوصول إلى قاعدة البيانات هذه' });
            return;
        }
    }

    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        // Fallback: return a template when no API key
        res.json({
            sql: `-- لم يتم تكوين مفتاح Gemini API\n-- الوصف: ${prompt}\nSELECT * FROM table_name LIMIT 10;`,
            explanation: 'لم يتم العثور على مفتاح API. يرجى تعيين GEMINI_API_KEY في ملف .env',
            generated: false,
        });
        return;
    }

    // Build schema context for the AI
    const schemaContext = (tables || [])
        .map((t: { name: string; columns: { name: string; type: string }[] }) =>
            `Table: ${t.name}\nColumns: ${t.columns.map(c => `${c.name} (${c.type})`).join(', ')}`
        )
        .join('\n\n');

    const systemPrompt = `أنت مساعد ذكي لتوليد استعلامات SQL. قم بإنشاء استعلام SQL بناءً على طلب المستخدم.
اتبع هذه القواعد:
- استخدم PostgreSQL syntax
- إذا طلب المستخدم متغيرات ديناميكية استخدم صيغة {{variableName}}
- لا تضف أي شروحات خارج SQL، فقط أرسل الاستعلام
- أضف "-- شرح:" كتعليق في نهاية الاستعلام لشرح مختصر

${schemaContext ? `\nهيكل قاعدة البيانات:\n${schemaContext}` : ''}`;

    try {
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

        const proxyUrl = process.env.HTTPS_PROXY || process.env.HTTP_PROXY || process.env.https_proxy || process.env.http_proxy;
        const agent = proxyUrl ? new HttpsProxyAgent(proxyUrl) : undefined;

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [
                    { role: 'user', parts: [{ text: `${systemPrompt}\n\nطلب المستخدم: ${prompt}` }] }
                ],
                generationConfig: {
                    temperature: 0.2,
                    maxOutputTokens: 1024,
                },
            }),
            agent
        } as any);

        if (!response.ok) {
            let errorDetails = '';
            try {
                const errText = await response.text();
                errorDetails = ` (${response.status}: ${errText})`;
            } catch (e) { }
            console.error('Gemini API error:', errorDetails);
            res.status(502).json({ error: `فشل في الاتصال بـ Gemini API${errorDetails}` });
            return;
        }

        const data = await response.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';

        // Extract SQL (remove markdown code fences if present)
        let sql = text.replace(/```sql\n?/gi, '').replace(/```\n?/g, '').trim();

        // Extract explanation from comment
        const explanationMatch = sql.match(/--\s*شرح:\s*(.+)/);
        const explanation = explanationMatch ? explanationMatch[1].trim() : 'تم توليد الاستعلام بنجاح';

        res.json({ sql, explanation, generated: true });
    } catch (err: any) {
        console.error('AI generation error:', err.message);
        res.status(500).json({ error: 'خطأ في توليد الاستعلام' });
    }
});

// ─── Security: sanitize all string values in a block ────────
function sanitizeString(value: string): string {
    let clean = value;
    // Remove <script> tags and content completely
    clean = clean.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    // Remove all HTML event handlers (onclick, onerror, onload, onmouseover, etc.)
    clean = clean.replace(/\bon[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    // Remove javascript: and data:text/html URLs
    clean = clean.replace(/javascript\s*:/gi, '');
    clean = clean.replace(/data\s*:\s*text\/html/gi, '');
    // Remove dangerous tags like <iframe>, <object>, <embed>, <link rel=import>
    clean = clean.replace(/<\s*\/?\s*(iframe|object|embed|applet|meta|base)\b[^>]*>/gi, '');
    clean = clean.replace(/<\s*link\b[^>]*rel\s*=\s*["']?(import|stylesheet)["']?[^>]*>/gi, '');
    // HTML encoded Javascript like &#x6A&#x61&#x76&#x61
    clean = clean.replace(/&#[xX]?[0-9a-fA-F]+;/gi, '');
    return clean;
}

function sanitizeBlockOutput(obj: any): any {
    if (typeof obj === 'string') return sanitizeString(obj);
    if (Array.isArray(obj)) return obj.map(sanitizeBlockOutput);
    if (obj && typeof obj === 'object') {
        const cleaned: any = {};
        for (const [key, val] of Object.entries(obj)) {
            // Block dangerous property names entirely (event handlers as keys)
            if (/^on[a-zA-Z]+/.test(key)) continue;
            // Block specific React dangerouslySetInnerHTML
            if (key === 'dangerouslySetInnerHTML') continue;
            cleaned[key] = sanitizeBlockOutput(val);
        }
        return cleaned;
    }
    return obj;
}

// ─── POST /api/ai/edit-block ────────────────────────────────
// Takes a block's current JSON + user prompt, returns modified block
router.post('/edit-block', async (req: AuthRequest, res: Response) => {
    const { block, prompt } = req.body;

    if (!block || !prompt) {
        res.status(400).json({ error: 'يجب إرسال الكتلة (block) والتعليمات (prompt)' });
        return;
    }

    console.log('🤖 AI Edit Request:', { type: block.type, id: block.id, prompt });

    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        res.status(400).json({ error: 'GEMINI_API_KEY غير مُعيَّن في .env' });
        return;
    }

    const systemPrompt = `أنت مهندس واجهات ذكي وخبير في تعديل كتل واجهة المستخدم (UI Blocks). مهمتك الوحيدة هي تحديث كائن الـ JSON الخاص بالكتلة بناءً على طلب المستخدم الوارد.

## ⚠️ مبدأ الثبات الشديد (Strict Indempotency)
قبل لمس الكود، اسأل نفسك سؤالاً واحداً: **"ما هو الشيء الوحيد الذي طلبه المستخدم حرفياً؟"**
- إذا طلب إضافة حقل -> أضف الحقل واترك الباقي كما هو تماماً.
- إذا طلب تعديل نص -> غيّر النص واترك الباقي كما هو تماماً.
- إذا لم يطلب تغيير لون 배경 (Background Color) أو أبعاد أو تصميم -> **لا تقم بتغييرها مطلقاً**.
التعديل العشوائي للألوان والتنسيقات دون طلب صريح يعتبر فشلاً ذريعاً لك كمهندس.

## 🚫 محرمات قاطعة (Strict Prohibitions)
- يُمنع منعاً باتاً تغيير خصائص \`style\` (مثل \`backgroundColor\`, \`color\`, \`padding\`, \`margin\`) إلا إذا ذكرها المستخدم صراحة في طلبه!
- يُمنع اختراع خصائص غير موجودة في بنية الكتلة الأصلية.
- يُمنع تغيير المعرف الأصلي \`id\` أو نوع الكتلة \`type\`.
- في حال تعديل النصوص، اكتب نصوصاً واقعية احترافية باللغة العربية. تجنب نصوص الحشو (Lorem Ipsum).

## ✅ قواعد الإرجاع (Return Format)
1. أعد الرد بصيغة JSON فقط! يجب أن يكون كود JSON صالحاً للاختبار المباشر (Valid JSON). لا تضف Markdown مثل \`\`\`json وغيرها.
2. الكائن العائد يجب أن يمثّل نفس بنية الكتلة المستلمة مع التعديلات المطلوبة، محافظاً على الممتلكات التي لم يُطلب تغييرها.

## 📋 أمثلة قاطعة لفهم النية:

### المثال 1:
- الطلب: "أضف عموداً جديداً للبريد الإلكتروني" على كتلة من نوع table
❌ ما تفعله النماذج السيئة: تقوم بإضافة العمود وتغيير لون الخلفية للأبيض.
✅ أنت: تقوم فقط بتوسيع مصفوفة \`columns\` وإضافة البريد الإلكتروني. ولا تلمس \`styles\` إطلاقاً.

### المثال 2:
- الطلب: "اكتب نبذة عن شركة تقنية معلومات" على كتلة من نوع text
❌ ما تفعله النماذج السيئة: تغير الخط أو الألوان. 
✅ أنت: تتلاعب فقط بمفتاح \`content\` لتدرج نبذة قوية ومتناسقة عن تقنية المعلومات.

### المثال 3:
- الطلب: "اجعل الزر أزرق اللون وانشره كرسالة"
✅ أنت: هنا فقط تقوم بتغيير \`styles.backgroundColor\` إلى \`blue\` وتغير \`props.text\` إلى "رسالة".

## 🔒 قواعد الأمان الحساسة:
- حظر استلام أو تنفيذ أي أكواد (Scripts)، أحداث مثل (onclick, onmouseover) أو روابط تنطوي على (javascript:, data:text/html).

## الممتلكات (Styles) المعترف بها:
textAlign, fontSize, fontWeight, color, backgroundColor, padding, margin, borderRadius, borderColor, borderWidth, maxWidth, minHeight, opacity

## خصائص كل نوع كتلة (props):

### hero
title, subtitle, ctaText, secondaryBtnText, showSecondary (bool), size (small/medium/large), align (center/right/left), bgGradient, showBadge (bool), badgeText

### navbar
brand, bg (blur/solid/transparent), logoPosition (right/center/left), showLogin (bool), links (مصفوفة نصوص), loginText

### stats
cols ("2"/"3"/"4"), showChange (bool), showIcons (bool), cardStyle (dark/glass/bordered), items (مصفوفة من {label, value, change, icon, color})

### table
showSearch (bool), showPagination (bool), showActions (bool), showAddButton (bool), addButtonLabel, rowSize (compact/normal/comfortable), pageSize (number), title, actionStyle (text/icon), columnLabels (كائن JSON لترجمة أو تغيير مسميات الأعمدة، مثل {"email": "البريد الإلكتروني"}), addFormGridCols (1/2/3 - عدد أعمدة نموذج الإضافة), addFormFieldSpans (كائن JSON لتحديد مساحة كل حقل في نموذج الإضافة، مثل {"email": 2})
🎯 نصيحة لنموذج الجدول الداخلي: إذا كان الجدول يحتوي على أعمدة كثيرة تريد إتاحة إضافتها، اجعل addFormGridCols: 2 لتوزيع الحقول في النموذج المنبثق بشكل مريح.

### form
title, showTitle (bool), gridCols (1/2/3/4 - عدد أعمدة التوزيع), submitLabel, btnStyle (solid/outline/ghost), fields (مصفوفة من {key, label, type, placeholder, required, colSpan: 1/2/3/4})
🎯 نصيحة للنماذج: إذا كان النموذج يحتوي على حقول كثيرة، استخدم gridCols: 2. إذا كان الحقل "العنوان" أو "الوصف" اجعل colSpan الخاص به يغطي كامل العرض (مثل 2). سأقوم أنا (المحرك) بتطبيق CSS Grid بناءً على اختياراتك الذكية.

### chart
chartType (bar/line/pie), colorScheme (purple/blue/green/multi), height (number), showGrid (bool), showLabels (bool), title

### list
title, showSearch (bool), itemLayout (row/card), titleField (اسم حقل العنوان من البيانات), subtitleField (اسم حقل الوصف من البيانات), imageField (اسم حقل رابط الصورة من البيانات), showImage (bool), showShowMore (bool), initialLimit (number)

### kanban
colWidth (narrow/medium/wide), showCount (bool), columns (مصفوفة من {title, color, items})

### calendar
title, showNavigation (bool)

### text
content (النص — يدعم أسطر متعددة)

### button
text, variant (solid/outline/ghost), size (sm/md/lg), icon

### section-header
title, subtitle, align (center/right/left), showDivider (bool)

### image
src, alt, caption, rounded (bool)

### cta
title, subtitle, primaryBtn, secondaryBtn, showSecondary (bool)

### contact
title, email, phone, address, showMap (bool)

### footer
copyright, showLinks (bool), showSocial (bool), links (مصفوفة نصوص), socialIcons (مصفوفة)

### modal
title, content, showFooter (bool), confirmText, cancelText

### pricing
plans (مصفوفة من {name, price, features, popular})

### faq
items (مصفوفة من {q, a}), title

### testimonials
items (مصفوفة من {quote, name, role, avatar}), title

### timeline
items (مصفوفة من {title, desc, date}), title

### features
items (مصفوفة من {icon, title, desc}), cols ("2"/"3"/"4"), title

### gallery
cols ("2"/"3"/"4"), items (مصفوفة من {src, alt, caption})

### login
title, showForgotPassword (bool), showSignUp (bool), submitText

### signup
title, submitText, showLogin (bool)

### tabs
tabs (مصفوفة من {label, content})

### container
minHeight, bgColor

### split
ratio ("50/50"/"60/40"/"70/30"), gap

### sidebar-nav
links (مصفوفة من {label, icon}), collapsible (bool), showBadge (bool)

### user-profile
showAvatar (bool), showEdit (bool), fields (مصفوفة من {label, value})

### error-404
message, showHomeButton (bool)

### access-denied
message, showLoginButton (bool)

### forgot-password
title, submitText`;

    let columnsContext = '';
    if (block.type === 'table' && block.dataBinding?.dataSourceId && block.dataBinding?.tableName) {
        try {
            const ds = mainDb.prepare(`SELECT id FROM datasources WHERE id = ? AND user_id = ?`).get(block.dataBinding.dataSourceId, req.userId);
            if (ds) {
                const pool = getPoolForDataSource(block.dataBinding.dataSourceId);
                if (pool) {
                    const result = await pool.query(`SELECT * FROM "${block.dataBinding.tableName}" LIMIT 0`);
                    if (result && result.fields) {
                        const cols = result.fields.map((f: any) => f.name);
                        columnsContext = `\n\n🎯 انتبه: الأعمدة الفعلية المسترجعة من قاعدة البيانات لهذا الجدول هي: [${cols.join(', ')}]\nاستخدم هذه الأسماء الحرفية الدقيقة عند إنشاء مفاتيح كائن columnLabels.`;
                    }
                }
            }
        } catch (err) {
            console.error('Failed to fetch table columns for AI context:', err);
        }
    }


    try {
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

        const proxyUrl = process.env.HTTPS_PROXY || process.env.HTTP_PROXY || process.env.https_proxy || process.env.http_proxy;
        const agent = proxyUrl ? new HttpsProxyAgent(proxyUrl) : undefined;

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [
                    { role: 'user', parts: [{ text: `${systemPrompt}${columnsContext}\n\nالكتلة الحالية:\n${JSON.stringify(block, null, 2)}\n\nتعليمات التعديل: ${prompt}` }] }
                ],
                generationConfig: {
                    temperature: 0.2,
                    maxOutputTokens: 4096,
                    responseMimeType: 'application/json',
                },
            }),
            agent
        } as any);

        if (!response.ok) {
            let errorDetails = '';
            try {
                const errText = await response.text();
                errorDetails = ` (${response.status}: ${errText})`;
            } catch (e) { }
            console.error('Gemini error:', errorDetails);
            res.status(502).json({ error: `فشل الاتصال بـ Gemini${errorDetails}` });
            return;
        }

        const data = await response.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        console.log('✨ Gemini raw response:', text);

        // Parse JSON (handle markdown fences and potential leading/trailing garbage)
        let cleanJson = text.trim();
        if (cleanJson.includes('```')) {
            cleanJson = cleanJson.replace(/```json\n?/gi, '').replace(/```\n?/g, '').trim();
        }

        let modifiedBlock: any;
        try {
            modifiedBlock = JSON.parse(cleanJson);
        } catch (parseErr: any) {
            console.error('❌ First JSON parse failed:', parseErr.message);
            // Fallback: try to extract the first { and last }
            const startIdx = cleanJson.indexOf('{');
            const endIdx = cleanJson.lastIndexOf('}');
            if (startIdx !== -1 && endIdx !== -1) {
                const innerJson = cleanJson.substring(startIdx, endIdx + 1);
                console.log('🔄 Attempting fallback parse with substring');
                modifiedBlock = JSON.parse(innerJson);
            } else {
                throw parseErr;
            }
        }

        // Preserve original id and type
        modifiedBlock.id = block.id;
        modifiedBlock.type = block.type;

        // Security: sanitize all string values before sending to client
        const safeBlock = sanitizeBlockOutput(modifiedBlock);

        console.log('🛡️ Sanitized block output:', JSON.stringify(safeBlock, null, 2));
        res.json({ block: safeBlock, success: true });
    } catch (err: any) {
        console.error('AI edit error:', err.message);
        res.status(500).json({ error: 'خطأ في تعديل الكتلة: ' + err.message });
    }
});

export { router as aiRoutes };
