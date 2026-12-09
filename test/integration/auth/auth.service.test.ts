import {
    EmailAlreadyExistsError,
    EmailVerifyTokenExpiredError,
    EmailVerifyTokenNotFoundError,
    InvalidCredentialsError,
    PasswordResetTokenInvalidError,
} from '@/auth/auth.errors.js';
import { createAuthService } from '@/auth/auth.service.js';
import type { AuthService } from '@/auth/auth.types.js';
import { createDb } from '@/db/db.js';
import { runMigrations } from '@/db/migrate.js';
import * as schema from '@/db/schema.js';
import { createUserRepo } from '@/db/user.repo.js';
import type { UserRepo } from '@/db/user.repo.types.js';
import {
    PostgreSqlContainer,
    StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import { eq, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { Pool } from 'pg';
import {
    afterAll,
    afterEach,
    beforeAll,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { TEST_IMAGES } from '../images.js';

let container: StartedPostgreSqlContainer;
let db: NodePgDatabase<typeof schema>;
let userRepo: UserRepo;
let authService: AuthService;
let pool: Pool;

const mockMailService = {
    sendVerificationMail: vi.fn<(to: string, token: string) => Promise<void>>(),
    sendPasswordResetToken: vi.fn(),
};
beforeAll(async () => {
    container = await new PostgreSqlContainer(TEST_IMAGES.postgres)
        .withDatabase('authentication')
        .withUsername('postgres')
        .withPassword('password')
        .withExposedPorts(5432)
        .start();

    const created = createDb(container.getConnectionUri());
    db = created.db;
    pool = created.pool;
    // the same migrations as development and production
    await runMigrations(db);

    userRepo = createUserRepo(db);
    authService = createAuthService(userRepo, mockMailService);
});

afterAll(async () => {
    await pool.end();
    await container.stop();
});

beforeEach(() => {
    vi.clearAllMocks();
});

afterEach(async () => {
    // empty every table but roles (created by the migrations), ids from 1 again: each test
    // starts from the same state
    await db.execute(
        sql`TRUNCATE users, user_roles, email_verification_tokens, password_reset_tokens, refresh_tokens RESTART IDENTITY CASCADE`,
    );
    vi.useRealTimers();
});

describe('migrations', () => {
    it('create the account roles', async () => {
        const rows = await db.select().from(schema.roles);
        expect(rows.map((r) => r.roleKey).sort()).toEqual([
            'admin',
            'user',
            'youtube-stream-control',
        ]);
    });
});

describe('signup', () => {
    it('create new user', async () => {
        const signupInput = { email: 'email@mail.com', password: 'password' };
        await authService.signup(signupInput);
        const user = await userRepo.getUserByEmail('email@mail.com');
        expect(user).toBeTruthy();
        expect(user!.emailVerified).toBe(false);
        expect(
            user!.userRoles.map((userRole) => userRole.role.roleKey),
        ).toEqual(['user']);
    });

    it('throw EmailAlreadyExist', async () => {
        const signupInput = { email: 'email@mail.com', password: 'password' };
        await authService.signup(signupInput);
        await expect(authService.signup(signupInput)).rejects.toThrow(
            EmailAlreadyExistsError,
        );
    });
});
describe('login', () => {
    it('login successful', async () => {
        const credentials = { email: 'email@mail.com', password: 'password' };
        await authService.signup(credentials);
        const rawToken = mockMailService.sendVerificationMail.mock.calls[0]![1];
        await authService.verifyEmail({ token: rawToken });
        const token = await authService.login(
            credentials,
            () => 'access-token',
            () => 'refresh-token',
        );
        expect(token).toEqual({
            accessToken: 'access-token',
            refreshToken: 'refresh-token',
        });
    });
    it('throw InvalidCredentialsError with wrong password', async () => {
        const credentials = { email: 'email@mail.com', password: 'password' };
        await authService.signup(credentials);
        const wrongCredentails = {
            email: 'email@mail.com',
            password: 'wrong-password',
        };
        await expect(
            authService.login(
                wrongCredentails,
                () => 'access-token',
                () => 'refresh-token',
            ),
        ).rejects.toThrow(InvalidCredentialsError);
    });
    it('throw InvalidCredentialsError with wrong email', async () => {
        const credentials = {
            email: 'email@mail.com',
            password: 'password',
        };
        await authService.signup(credentials);
        const wrongCredentails = {
            email: 'wrong-email@mail.com',
            password: 'password',
        };
        await expect(
            authService.login(
                wrongCredentails,
                () => 'access-token',
                () => 'refresh-token',
            ),
        ).rejects.toThrow(InvalidCredentialsError);
    });
});
describe('verifyEmail', () => {
    it('verifyEmail', async () => {
        const signupInput = { email: 'email@mail.com', password: 'password' };
        await authService.signup(signupInput);
        const beforeVerify = await userRepo.getUserByEmailAndByVerified(
            'email@mail.com',
            true,
        );
        const rawToken: string =
            mockMailService.sendVerificationMail.mock.calls[0]![1];
        await authService.verifyEmail({ token: rawToken });
        const afterVerify = await userRepo.getUserByEmailAndByVerified(
            'email@mail.com',
            true,
        );
        expect(beforeVerify).toBeFalsy();
        expect(afterVerify).toBeTruthy();
    });
    it('throw EmailVerifyTokenNotFoundError', async () => {
        const signupInput = { email: 'email@mail.com', password: 'password' };
        await authService.signup(signupInput);
        const rawToken = mockMailService.sendVerificationMail.mock.calls[0]![1];
        const wrongToken = 'x'.repeat(rawToken.length);
        await expect(
            authService.verifyEmail({ token: wrongToken }),
        ).rejects.toThrow(EmailVerifyTokenNotFoundError);
        const user = await userRepo.getUserByEmailAndByVerified(
            'email@mail.com',
            true,
        );
        expect(user).toBeFalsy();
    });
    it('throw EmailVerifyTokenExpiredError after 2 days', async () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2000-01-01'));
        const signupInput = { email: 'email@mail.com', password: 'password' };
        await authService.signup(signupInput);
        const rawToken = mockMailService.sendVerificationMail.mock.calls[0]![1];
        vi.setSystemTime(new Date('2000-01-03'));
        await expect(
            authService.verifyEmail({ token: rawToken }),
        ).rejects.toThrow(EmailVerifyTokenExpiredError);
        const user = await userRepo.getUserByEmailAndByVerified(
            'email@mail.com',
            true,
        );
        expect(user).toBeFalsy();
    });
});
describe('resendVerificationEmail', () => {
    it('resend verification successful', async () => {
        const signupInput = { email: 'email@mail.com', password: 'password' };
        await authService.signup(signupInput);
        const beforeVerify = await userRepo.getUserByEmailAndByVerified(
            'email@mail.com',
            true,
        );
        const tokenToInvalidate =
            mockMailService.sendVerificationMail.mock.calls[0]![1];
        await authService.resendVerificationEmail({ email: 'email@mail.com' });
        await expect(
            authService.verifyEmail({ token: tokenToInvalidate }),
        ).rejects.toThrow(EmailVerifyTokenNotFoundError);
        const tokenToVerify =
            mockMailService.sendVerificationMail.mock.calls[1]![1];
        await authService.verifyEmail({ token: tokenToVerify });
        const afterVerify = await userRepo.getUserByEmailAndByVerified(
            'email@mail.com',
            true,
        );
        expect(beforeVerify).toBeFalsy();
        expect(afterVerify).toBeTruthy();
    });
    it('resend verification when user not found', async () => {
        await authService.resendVerificationEmail({ email: 'email@mail.com' });
        expect(mockMailService.sendVerificationMail).toHaveBeenCalledTimes(0);
    });
});
describe('forgotPassword', () => {
    it('forgotPassword mail sent successfully', async () => {
        const signupInput = { email: 'email@mail.com', password: 'password' };
        await authService.signup(signupInput);
        const verifyToken =
            mockMailService.sendVerificationMail.mock.calls[0]![1];

        await authService.verifyEmail({ token: verifyToken });

        await authService.forgotPassword({ email: 'email@mail.com' });
        const rawResetToken =
            mockMailService.sendPasswordResetToken.mock.calls[0]![1];
        expect(rawResetToken).toBeTruthy();
        expect(mockMailService.sendPasswordResetToken).toHaveBeenCalledOnce();
    });
    it('do not send email when user not found', async () => {
        await authService.forgotPassword({ email: 'not-found@mail.com' });
        expect(mockMailService.sendPasswordResetToken).toHaveBeenCalledTimes(0);
    });
    it('do not send email when user not verified', async () => {
        const signupInput = { email: 'email@mail.com', password: 'password' };
        await authService.signup(signupInput);
        await authService.forgotPassword({ email: 'email@mail.com' });
        await authService.forgotPassword({ email: 'email@mail.com' });
        expect(mockMailService.sendPasswordResetToken).toHaveBeenCalledTimes(0);
    });
});
describe('resetPassword', async () => {
    it('resetPassword successful', async () => {
        const signupInput = { email: 'email@mail.com', password: 'password' };
        await authService.signup(signupInput);
        const verifyToken =
            mockMailService.sendVerificationMail.mock.calls[0]![1];

        await authService.verifyEmail({ token: verifyToken });

        await authService.forgotPassword({ email: 'email@mail.com' });
        const rawResetToken: string =
            mockMailService.sendPasswordResetToken.mock.calls[0]![1];
        await authService.resetPassword({
            token: rawResetToken,
            password: 'new-password',
        });
        const jwtToken = await authService.login(
            { email: 'email@mail.com', password: 'new-password' },
            () => 'access-token',
            () => 'refresh-token',
        );
        expect(jwtToken).toEqual({
            accessToken: 'access-token',
            refreshToken: 'refresh-token',
        });
    });
    it('throw PasswordResetTokenInvalidError when reset token is expired', async () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2000-01-01'));
        const signupInput = { email: 'email@mail.com', password: 'password' };
        await authService.signup(signupInput);
        const verifyToken =
            mockMailService.sendVerificationMail.mock.calls[0]![1];

        await authService.verifyEmail({ token: verifyToken });

        await authService.forgotPassword({ email: 'email@mail.com' });
        const rawResetToken: string =
            mockMailService.sendPasswordResetToken.mock.calls[0]![1];
        vi.setSystemTime(new Date('2000-01-02'));
        await expect(
            authService.resetPassword({
                token: rawResetToken,
                password: 'new-password',
            }),
        ).rejects.toThrow(PasswordResetTokenInvalidError);
    });
    it('throw PasswordResetTokenInvalidError when reset token has no userId', async () => {
        await expect(
            authService.resetPassword({
                token: 'not-existent-token',
                password: 'new-password',
            }),
        ).rejects.toThrow(PasswordResetTokenInvalidError);
    });
});
describe('refresh', () => {
    it('refreshToken successful', async () => {
        //setup
        const signupInput = { email: 'email@mail.com', password: 'password' };
        await authService.signup(signupInput);
        const verifyToken =
            mockMailService.sendVerificationMail.mock.calls[0]![1];
        await authService.verifyEmail({ token: verifyToken });
        let accessCounter = 0;
        const jwtSignAccess = () => `access-token${accessCounter++}`;
        const jwtSignRefresh = (userId: string, jti: string) =>
            JSON.stringify({
                sub: userId,
                jti: jti,
            });
        const jwtVerifyRefresh = (token: string) =>
            JSON.parse(token) as {
                sub: string;
                jti: string;
            };
        const loginResponse = await authService.login(
            { email: 'email@mail.com', password: 'password' },
            jwtSignAccess,
            jwtSignRefresh,
        );

        //fetch refresh token from db
        const user = await userRepo.getUserByEmailAndByVerified(
            'email@mail.com',
            true,
        );
        expect(user).toBeTruthy();

        const [oldRefreshTokenDbRow] = await db
            .select()
            .from(schema.refreshTokens)
            .where(eq(schema.refreshTokens.userId, user!.id))
            .limit(1);
        expect(oldRefreshTokenDbRow).toBeTruthy();
        expect(oldRefreshTokenDbRow!.revoked).toBe(false);

        //refresh!
        const { accessToken, refreshToken } = await authService.refreshToken(
            loginResponse.refreshToken,
            jwtSignAccess,
            jwtSignRefresh,
            jwtVerifyRefresh,
        );
        expect(accessToken).not.toEqual(loginResponse.accessToken);
        expect(refreshToken).not.toEqual(loginResponse.refreshToken);

        //refetch old token to verify it is revoked
        const [revokedTokenDbRow] = await db
            .select()
            .from(schema.refreshTokens)
            .where(eq(schema.refreshTokens.id, oldRefreshTokenDbRow!.id))
            .limit(1);
        expect(revokedTokenDbRow).toBeTruthy();
        expect(revokedTokenDbRow!.revoked).toBe(true);

        //check that there is a new non revoked token
        const refreshTokens = await db
            .select()
            .from(schema.refreshTokens)
            .where(eq(schema.refreshTokens.userId, user!.id));
        expect(refreshTokens).toHaveLength(2);
        const activeTokens = refreshTokens.filter((t) => !t.revoked);
        expect(activeTokens).toHaveLength(1);
    });
});
describe('logout', () => {
    it('logout successful', async () => {
        //setup
        const signupInput = { email: 'email@mail.com', password: 'password' };
        await authService.signup(signupInput);
        const verifyToken =
            mockMailService.sendVerificationMail.mock.calls[0]![1];
        await authService.verifyEmail({ token: verifyToken });
        let accessCounter = 0;
        const jwtSignAccess = () => `access-token${accessCounter++}`;
        const jwtSignRefresh = (userId: string, jti: string) =>
            JSON.stringify({
                sub: userId,
                jti: jti,
            });
        const jwtVerifyRefresh = (token: string) =>
            JSON.parse(token) as {
                sub: string;
                jti: string;
            };
        const loginResponse = await authService.login(
            { email: 'email@mail.com', password: 'password' },
            jwtSignAccess,
            jwtSignRefresh,
        );

        //fetch refresh token from db
        const user = await userRepo.getUserByEmailAndByVerified(
            'email@mail.com',
            true,
        );
        expect(user).toBeTruthy();

        const [refreshTokenDbRow] = await db
            .select()
            .from(schema.refreshTokens)
            .where(eq(schema.refreshTokens.userId, user!.id))
            .limit(1);
        expect(refreshTokenDbRow).toBeTruthy();
        expect(refreshTokenDbRow!.revoked).toBe(false);

        //logout
        await authService.logout(loginResponse.refreshToken, jwtVerifyRefresh);

        //refetch token to verify it is revoked
        const [revokedTokenDbRow] = await db
            .select()
            .from(schema.refreshTokens)
            .where(eq(schema.refreshTokens.id, refreshTokenDbRow!.id))
            .limit(1);
        expect(revokedTokenDbRow).toBeTruthy();
        expect(revokedTokenDbRow!.revoked).toBe(true);
    });
});
