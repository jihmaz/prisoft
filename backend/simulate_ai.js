const fetch = require('node-fetch');
const token = 'PASTE_TOKEN_HERE'; // I need a token!
const block = { id: 'test_id', type: 'text', props: { content: 'Old text' }, styles: {} };
const prompt = 'غيّر النص إلى "مرحباً بكم"';

async function testEdit() {
    const res = await fetch('http://localhost:4000/api/ai/edit-block', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ block, prompt }),
    });
    console.log('Status:', res.status);
    const data = await res.json();
    console.log('Data:', JSON.stringify(data, null, 2));
}
testEdit();
