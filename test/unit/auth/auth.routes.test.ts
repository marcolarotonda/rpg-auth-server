import build from '@/app.js';
import {
    InvalidCredentialsError,
    UsernameAlreadyExistsError,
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
            body: { username: 'username', password: 'password' },
        });
        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({ token: 'jwt-token' });
    });
    it('400 when missing username', async () => {
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/login'),
            body: { password: 'password' },
        });
        expect(response.statusCode).toBe(400);
        expect(response.json()).toEqual({
            message: "body must have required property 'username'",
        });
    });
    it('400 when missing password', async () => {
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/login'),
            body: { username: 'username' },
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
            body: { username: 'invalid-user', password: 'invalid-password' },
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
            body: { username: 'username', password: 'password' },
        });
        expect(response.statusCode).toBe(201);
        expect(response.json()).toEqual({ message: 'User created' });
    });
    it('409 when username already exists', async () => {
        mockAuthService.signup.mockRejectedValue(
            new UsernameAlreadyExistsError('duplicate-username'),
        );
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/signup'),
            body: { username: 'duplicate-username', password: 'password' },
        });
        expect(response.statusCode).toBe(409);
        expect(response.json()).toEqual({
            message: 'username duplicate-username not available',
        });
    });
});
