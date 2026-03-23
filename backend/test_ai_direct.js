const jwt = require('jsonwebtoken');
const fetch = require('node-fetch');

const JWT_SECRET = 'bannaa-secret-key-change-in-production';
const token = jwt.sign({ userId: 'test_user', email: 'test@example.com', role: 'user' }, JWT_SECRET);

const block = { id: 'test_id', type: 'text', props: { content: 'نص قديم' }, styles: {} };
const prompt = 'غيّر النص إلى "مرحباً بالعالم"';

async function testEdit() {
    try {
        console.log('Testing AI edit-block...');
        const res = await fetch('http://localhost:4000/api/ai/edit-block', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ block, prompt }),
        });
        console.log('Status:', res.status);
        const data = await res.json();
        console.log('Response:', JSON.stringify(data, null, 2));
    } catch (err) {
        console.error('Error:', err.message);
    }
}
await testEdit();
