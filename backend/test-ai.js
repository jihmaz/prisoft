const jwt = require('jsonwebtoken');
const fetch = require('node-fetch');

async function test() {
    const JWT_SECRET = process.env.JWT_SECRET || 'bannaa-secret-key-change-in-production';
    const token = jwt.sign({ userId: 'test-user', email: 'test@test.com', role: 'admin' }, JWT_SECRET);

    const block = {
        "id": "blk-1234",
        "type": "table",
        "label": "جدول البيانات",
        "labelAr": "جدول",
        "category": "data",
        "props": {
            "title": "جدول المستخدمين",
            "showSearch": true,
            "showPagination": true,
            "showActions": true,
            "showAddButton": true,
            "rowSize": "normal",
            "pageSize": 10
        },
        "styles": {
            "padding": "16px",
            "backgroundColor": "#1A1D26"
        }
    };

    const prompt = "غيّر أزرار الإجراءات إلى أيقونات وغيّر عناوين الأعمدة إلى الإنجليزية";

    const res = await fetch('http://localhost:4000/api/ai/edit-block', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ block, prompt })
    });

    const data = await res.json();
    console.log(JSON.stringify(data, null, 2));
}

test().catch(console.error);
