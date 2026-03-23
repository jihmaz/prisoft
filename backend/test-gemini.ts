import dotenv from 'dotenv';
import fetch from 'node-fetch';
import { HttpsProxyAgent } from 'https-proxy-agent';

// Load .env
dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

if (!apiKey) {
    console.error('❌ Error: GEMINI_API_KEY is missing from .env');
    process.exit(1);
}

const proxyUrl = process.env.HTTPS_PROXY || process.env.HTTP_PROXY || process.env.https_proxy || process.env.http_proxy;
const agent = proxyUrl ? new HttpsProxyAgent(proxyUrl) : undefined;

console.log('🤖 Model:', model);
console.log('🔑 API Key:', apiKey.substring(0, 8) + '...');
console.log('🌐 Proxy:', proxyUrl || 'None');

async function testGemini() {
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    try {
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [
                    { role: 'user', parts: [{ text: 'قل مرحباً باللغة العربية' }] }
                ],
                generationConfig: {
                    temperature: 0.1,
                    maxOutputTokens: 100,
                },
            }),
            agent
        } as any);

        if (!response.ok) {
            const errText = await response.text();
            console.error(`❌ HTTP Error: ${response.status}`);
            console.error(errText);
            return;
        }

        const data = await response.json() as any;
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        console.log('✅ Success! Response:');
        console.log('-------------------------');
        console.log(text.trim());
        console.log('-------------------------');

    } catch (err: any) {
        console.error('❌ Network/Fetch Error:');
        console.error(err.message);
    }
}

await testGemini();
