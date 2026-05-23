import build from '@/app.js';
import {
    EmailAlreadyExistsError,
    InvalidCredentialsError,
} from '@/auth/auth.errors.js';
import { apiUrl } from '@/const.js';
import type { Container } from '@/types.js';
import type { FastifyInstance } from 'fastify';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

let app: FastifyInstance;

beforeAll(async () => {
    const container: Container = {
        dbContainer: {} as Container['dbContainer'],
        userRepo: {} as Container['userRepo'],
        authService: mockAuthService,
    };

    app = build(container);
    await app.ready();
});

const mockAuthService = {
    login: vi.fn(),
    signup: vi.fn(),
};

beforeEach(async () => {
    vi.clearAllMocks();
});

describe('login', () => {
    it('200', async () => {
        mockAuthService.login.mockResolvedValue('jwt-token');
        console.log(`fastify app: ${app}`);
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/login'),
            body: { email: 'user@mail.com', password: 'password' },
        });
        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({ token: 'jwt-token' });
    });
    it('400 when username is not email', async () => {
        console.log(`fastify app: ${app}`);
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/login'),
            body: { email: 'username', password: 'password' },
        });
        expect(response.statusCode).toBe(400);
        expect(response.json()).toEqual({
            message: 'body/email must match format "email"',
        });
    });
    it('400 when missing email', async () => {
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/login'),
            body: { password: 'password' },
        });
        expect(response.statusCode).toBe(400);
        expect(response.json()).toEqual({
            message: "body must have required property 'email'",
        });
    });
    it('400 when missing password', async () => {
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/login'),
            body: { email: 'user@mail.com' },
        });
        expect(response.statusCode).toBe(400);
        expect(response.json()).toEqual({
            message: "body must have required property 'password'",
        });
    });
    it('401 when invalid login', async () => {
        mockAuthService.login.mockRejectedValue(new InvalidCredentialsError());
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/login'),
            body: {
                email: 'invalid-user@mail.com',
                password: 'invalid-password',
            },
        });
        expect(response.statusCode).toBe(401);
        expect(response.json()).toEqual({ message: 'invalid credentials' });
    });
});
describe('signup', () => {
    it('201', async () => {
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/signup'),
            body: { email: 'user@mail.com', password: 'password' },
        });
        expect(response.statusCode).toBe(201);
        expect(response.json()).toEqual({ message: 'User created' });
    });
    it('400 when email is not email', async () => {
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/signup'),
            body: { email: 'username', password: 'password' },
        });
        expect(response.statusCode).toBe(400);
        expect(response.json()).toEqual({
            message: 'body/email must match format "email"',
        });
    });
    it('409 when email already exists', async () => {
        mockAuthService.signup.mockRejectedValue(
            new EmailAlreadyExistsError('duplicate-email'),
        );
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/signup'),
            body: {
                email: 'duplicate-email@mail.com',
                password: 'password',
            },
        });
        expect(response.statusCode).toBe(409);
        expect(response.json()).toEqual({
            message: 'email duplicate-email already registered',
        });
    });
});
