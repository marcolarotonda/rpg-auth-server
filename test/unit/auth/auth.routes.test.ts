import build from '@/app.js';
import {
    EmailAlreadyExistsError,
    EmailVerifyTokenExpiredError,
    EmailVerifyTokenNotFoundError,
    InvalidCredentialsError,
    PasswordResetTokenInvalidError,
    RefreshTokenInvalidError,
} from '@/auth/auth.errors.js';
import { ACCESS_TOKEN_TYP, JWT_ISSUER } from '@/plugins/jwt.js';
import type { Container } from '@/types.js';
import type { FastifyJWT } from '@fastify/jwt';
import type { FastifyInstance } from 'fastify';
import { generateKeyPairSync } from 'node:crypto';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

let app: FastifyInstance;
const { publicKey, privateKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

const apiPrefix = 'api-prefix';
beforeAll(async () => {
    const container: Container = {
        dbContainer: {} as Container['dbContainer'],
        userRepo: {} as Container['userRepo'],
        authService: mockAuthService,
        publicKey: publicKey,
        privateKey: privateKey,
        apiPrefix: apiPrefix,
        frontendUrl: 'frontendUrl',
    };

    app = build(container);
    await app.ready();
});

const mockAuthService = {
    login: vi.fn(),
    signup: vi.fn(),
    verifyEmail: vi.fn(),
    resendVerificationEmail: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
    refreshToken: vi.fn(),
    logout: vi.fn(),
};

beforeEach(async () => {
    vi.clearAllMocks();
});

function apiUrl(url: string): string {
    return `${apiPrefix}${url}`;
}
describe('login', () => {
    it('200', async () => {
        mockAuthService.login.mockResolvedValue({
            accessToken: 'access-token',
            refreshToken: 'refresh-token',
        });
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/login'),
            body: { email: 'user@mail.com', password: 'password' },
        });
        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({
            accessToken: 'access-token',
        });
        const setCookieHeader = response.headers['set-cookie'];
        expect(setCookieHeader).toContain('refreshToken=refresh-token');
        expect(setCookieHeader).toContain('HttpOnly');
        expect(setCookieHeader).toContain('Path=/auth/v1');
    });
    it('400 when username is not email', async () => {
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
describe('verify email', () => {
    it('200', async () => {
        const token = 'x'.repeat(64);
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/verify-email'),
            body: { token: token },
        });
        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({ message: 'Email verified' });
    });
    it('400 when token lentgh < 64', async () => {
        const token = 'x'.repeat(63);
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/verify-email'),
            body: { token: token },
        });
        expect(response.statusCode).toBe(400);
        expect(response.json()).toEqual({
            message: 'body/token must NOT have fewer than 64 characters',
        });
    });
    it('400 when token lentgh > 64', async () => {
        const token = 'x'.repeat(65);
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/verify-email'),
            body: { token: token },
        });
        expect(response.statusCode).toBe(400);
        expect(response.json()).toEqual({
            message: 'body/token must NOT have more than 64 characters',
        });
    });
    it('404 when token not found', async () => {
        const token = 'x'.repeat(64);
        mockAuthService.verifyEmail.mockRejectedValue(
            new EmailVerifyTokenNotFoundError(token),
        );
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/verify-email'),
            body: { token: token },
        });
        expect(response.statusCode).toBe(404);
        expect(response.json()).toEqual({
            message: `token ${token} not found`,
        });
    });
    it('404 when token expired', async () => {
        const token = 'x'.repeat(64);
        mockAuthService.verifyEmail.mockRejectedValue(
            new EmailVerifyTokenExpiredError(token),
        );
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/verify-email'),
            body: { token: token },
        });
        expect(response.statusCode).toBe(400);
        expect(response.json()).toEqual({
            message: `token ${token} expired`,
        });
    });
});
describe('resend-verification', () => {
    it('200', async () => {
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/resend-verification'),
            body: { email: 'email@mail.com' },
        });
        expect(mockAuthService.resendVerificationEmail).toHaveBeenCalledOnce();
        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({
            message: 'If a user exists, a verification email will be sent',
        });
    });
    it('400 when email has invalid format', async () => {
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/resend-verification'),
            body: { email: 'hello' },
        });
        expect(mockAuthService.resendVerificationEmail).toHaveBeenCalledTimes(
            0,
        );
        expect(response.statusCode).toBe(400);
        expect(response.json()).toEqual({
            message: 'body/email must match format "email"',
        });
    });
});
describe('forgot-password', () => {
    it('200', async () => {
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/forgot-password'),
            body: { email: 'email@mail.com' },
        });
        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({
            message:
                'If a user exists, an email with a reset link will be sent',
        });
        expect(mockAuthService.forgotPassword).toHaveBeenCalledOnce();
    });
    it('400 when mail has invalid format', async () => {
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/forgot-password'),
            body: { email: 'hello' },
        });
        expect(response.statusCode).toBe(400);
        expect(response.json()).toEqual({
            message: 'body/email must match format "email"',
        });
        expect(mockAuthService.forgotPassword).toHaveBeenCalledTimes(0);
    });
});
describe('reset-password', async () => {
    it('200', async () => {
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/reset-password'),
            body: { token: 'x'.repeat(64), password: 'new-password' },
        });
        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({
            message: 'Password reset completed',
        });
    });
    it('400 when password has less then 8 characters', async () => {
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/reset-password'),
            body: { token: 'x'.repeat(64), password: 'pass' },
        });
        expect(response.statusCode).toBe(400);
        expect(response.json()).toEqual({
            message: 'body/password must NOT have fewer than 8 characters',
        });
    });
    it('400 when token has more than 64 characters', async () => {
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/reset-password'),
            body: { token: 'x'.repeat(65), password: 'new-password' },
        });
        expect(response.statusCode).toBe(400);
        expect(response.json()).toEqual({
            message: 'body/token must NOT have more than 64 characters',
        });
    });
    it('400 when token has less than 64 characters', async () => {
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/reset-password'),
            body: { token: 'x'.repeat(63), password: 'new-password' },
        });
        expect(response.statusCode).toBe(400);
        expect(response.json()).toEqual({
            message: 'body/token must NOT have fewer than 64 characters',
        });
    });
    it('404 when PasswordResetTokenInvalidError', async () => {
        mockAuthService.resetPassword.mockRejectedValue(
            new PasswordResetTokenInvalidError('token'),
        );
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/reset-password'),
            body: { token: 'x'.repeat(64), password: 'new-password' },
        });
        expect(response.statusCode).toBe(404);
        expect(response.json()).toEqual({
            message: 'token token expired or already used',
        });
    });
});
describe('public-key', () => {
    it('200', async () => {
        const response = await app.inject({
            method: 'GET',
            url: apiUrl('/public-key'),
        });
        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({ publicKey: publicKey });
    });
});
describe('refresh', () => {
    it('200', async () => {
        mockAuthService.refreshToken.mockResolvedValue({
            accessToken: 'access-token',
            refreshToken: 'refresh-token',
        });
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/refresh'),
            cookies: { refreshToken: 'abc' },
        });
        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({ accessToken: 'access-token' });
        expect(mockAuthService.refreshToken).toHaveBeenCalledOnce();
        const setCookieHeader = response.headers['set-cookie'];
        expect(setCookieHeader).toContain('refreshToken=refresh-token');
        expect(setCookieHeader).toContain('HttpOnly');
        expect(setCookieHeader).toContain('Path=/auth/v1');
    });
    it('401 when cookies do not contain refreshToken', async () => {
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/refresh'),
        });
        expect(response.statusCode).toBe(401);
        expect(response.json()).toEqual({
            message: 'refreshToken cookie required',
        });
        expect(mockAuthService.refreshToken).not.toHaveBeenCalled();
    });
    it('401 when refresh token is invalid', async () => {
        mockAuthService.refreshToken.mockThrow(
            new RefreshTokenInvalidError('jti'),
        );
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/refresh'),
            cookies: { refreshToken: 'abc' },
        });
        expect(response.statusCode).toBe(401);
        expect(response.json()).toEqual({
            message: 'refresh token jti is invalid',
        });
        expect(mockAuthService.refreshToken).toHaveBeenCalledOnce();
    });
});
describe('logout', () => {
    it('204 when logout successful', async () => {
        const response = await app.inject({
            method: 'PATCH',
            url: apiUrl('/logout'),
            cookies: { refreshToken: 'abc' },
        });
        expect(response.statusCode).toBe(204);
        expect(mockAuthService.logout).toHaveBeenCalledOnce();
        const setCookieHeader = response.headers['set-cookie'];
        expect(setCookieHeader).toContain('refreshToken=;');
    });
    it('204 when refresh token is missing', async () => {
        const response = await app.inject({
            method: 'PATCH',
            url: apiUrl('/logout'),
        });
        expect(response.statusCode).toBe(204);
        expect(mockAuthService.logout).not.toHaveBeenCalled();
    });
});
const jwtClaims = {
    userId: 'user-id',
    email: 'user@mail.com',
    roles: ['user'],
};
/**
 * Signs a token that signAccessToken would never produce: the cast skips the FastifyJWT payload
 * type on purpose, to check that the verifiers reject it. `iss: null` leaves `iss` out.
 */
function forge(
    payload: object,
    {
        iss = JWT_ISSUER,
        typ = ACCESS_TOKEN_TYP,
    }: { iss?: string | null; typ?: string } = {},
): string {
    return app.jwt.sign(payload as FastifyJWT['payload'], {
        ...(iss !== null && { iss }),
        header: { alg: 'RS256', typ },
    });
}
describe('me', () => {
    it('400 when missing jwt token', async () => {
        const response = await app.inject({
            method: 'GET',
            url: apiUrl('/me'),
        });
        expect(response.statusCode).toBe(400);
        expect(response.json()).toEqual({
            message: "headers must have required property 'authorization'",
        });
    });
    it('401 when invalid jwt token', async () => {
        const response = await app.inject({
            method: 'GET',
            url: apiUrl('/me'),
            headers: { authorization: 'Bearer invalid-token' },
        });
        expect(response.statusCode).toBe(401);
    });
    it('200 when valid jwt token', async () => {
        const token = app.signAccessToken(jwtClaims);
        const response = await app.inject({
            method: 'GET',
            url: apiUrl('/me'),
            headers: { authorization: `Bearer ${token}` },
        });
        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual(jwtClaims);
    });
    it.each([
        ['a refresh token', () => app.signRefreshToken('user-id', 'jti')],
        [
            'a token with the default JWT typ',
            () => forge(jwtClaims, { typ: 'JWT' }),
        ],
        [
            'a token of another issuer',
            () => forge(jwtClaims, { iss: 'someone-else' }),
        ],
        ['a token without issuer', () => forge(jwtClaims, { iss: null })],
        [
            'a token without roles',
            () =>
                forge({
                    userId: 'user-id',
                    email: 'user@mail.com',
                }),
        ],
    ])('401 with %s', async (_, sign) => {
        const response = await app.inject({
            method: 'GET',
            url: apiUrl('/me'),
            headers: { authorization: `Bearer ${sign()}` },
        });
        expect(response.statusCode).toBe(401);
    });
});
describe('refresh token verification', () => {
    const refreshClaims = { sub: 'user-id', jti: 'jti' };
    /** Runs the real verifier the routes hand to the auth service. */
    function verifyInService() {
        mockAuthService.refreshToken.mockImplementation(
            async (token, _signAccess, _signRefresh, verify) => {
                verify(token);
                return { accessToken: 'access', refreshToken: 'refresh' };
            },
        );
    }
    it('accepts a refresh token', async () => {
        verifyInService();
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/refresh'),
            cookies: { refreshToken: app.signRefreshToken('user-id', 'jti') },
        });
        expect(response.statusCode).toBe(200);
    });
    it.each([
        ['an access token', () => app.signAccessToken(jwtClaims)],
        ['a malformed token', () => 'not-a-jwt'],
        [
            'a refresh token of another issuer',
            () => forge(refreshClaims, { typ: 'JWT', iss: 'someone-else' }),
        ],
        [
            'a refresh token without issuer',
            () => forge(refreshClaims, { typ: 'JWT', iss: null }),
        ],
    ])('401 with %s', async (_, sign) => {
        verifyInService();
        const response = await app.inject({
            method: 'POST',
            url: apiUrl('/refresh'),
            cookies: { refreshToken: sign() },
        });
        expect(response.statusCode).toBe(401);
        expect(response.json()).toEqual({
            message: 'refresh token is invalid',
        });
    });
});
