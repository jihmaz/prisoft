import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../index';

describe('Authentication API', () => {
    const testUser = {
        name: 'Test User',
        email: `test-${Date.now()}@example.com`,
        password: 'password123'
    };

    it('POST /api/auth/register should create a new user and return a token', async () => {
        const res = await request(app)
            .post('/api/auth/register')
            .send(testUser);
        
        expect(res.status).toBe(201);
        expect(res.body).toHaveProperty('token');
        expect(res.body.user.email).toBe(testUser.email.toLowerCase());
    });

    it('POST /api/auth/login should return a token for valid credentials', async () => {
        const res = await request(app)
            .post('/api/auth/login')
            .send({
                email: testUser.email,
                password: testUser.password
            });
        
        expect(res.status).toBe(200);
        expect(res.body).toHaveProperty('token');
    });

    it('POST /api/auth/login should return 401 for invalid password', async () => {
        const res = await request(app)
            .post('/api/auth/login')
            .send({
                email: testUser.email,
                password: 'wrongpassword'
            });
        
        expect(res.status).toBe(401);
    });

    it('GET /api/auth/me should return user info with valid token', async () => {
        // First, login to get a token
        const loginRes = await request(app)
            .post('/api/auth/login')
            .send({
                email: testUser.email,
                password: testUser.password
            });
        
        const token = loginRes.body.token;

        const res = await request(app)
            .get('/api/auth/me')
            .set('Authorization', `Bearer ${token}`);
        
        expect(res.status).toBe(200);
        expect(res.body.email).toBe(testUser.email.toLowerCase());
    });
});
