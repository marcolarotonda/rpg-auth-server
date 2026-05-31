import {
    EmailAlreadyExistsError,
    EmailVerifyTokenExpiredError,
    EmailVerifyTokenNotFoundError,
    InvalidCredentialsError,
    PasswordResetTokenInvalidError,
} from '@/auth/auth.errors.js';
import { createAuthService } from '@/auth/auth.service.js';
import type { LoginBody, SignJwt, SignupBody } from '@/auth/auth.types.js';
import type { AuthService } from '@/auth/auth.types.js';
import bcrypt from 'bcryptjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockRepo = {
    getUserByEmail: vi.fn(),
    getUserByEmailAndByVerified: vi.fn(),
    insertUser: vi.fn(),
    verifyEmail: vi.fn(),
    invalidateVerificationTokens: vi.fn(),
    insertVerificationMailToken: vi.fn(),
    insertResetPasswordToken: vi.fn(),
    invalidateResetPasswordTokens: vi.fn(),
    getUserIdFromPasswordResetToken: vi.fn(),
    resetPassword: vi.fn(),
};

const mockMailService = {
    sendVerificationMail: vi.fn(),
    sendPasswordResetToken: vi.fn(),
};

vi.mock('bcryptjs', () => ({
    default: {
        hash: vi.fn(),
        compare: vi.fn(),
    },
}));

let authService: AuthService;

beforeEach(() => {
    vi.clearAllMocks();
    authService = createAuthService(mockRepo, mockMailService);
});

describe('login', () => {
    let loginInput: LoginBody;
    let jwtSign: SignJwt;
    beforeEach(async () => {
        loginInput = { email: 'email@mail.com', password: 'password' };
        jwtSign = vi.fn(() => 'token');
    });

    it('return jwt token', async () => {
        //@ts-expect-error boolean
        vi.mocked(bcrypt.compare).mockResolvedValue(true);
        const user = {
            id: 1,
            userId: 'random-uuid',
            email: 'email@mail.com',
            emailVerified: true,
            passwordHash: 'hashed-password',
            createdAt: new Date(),
            updatedAt: new Date(),
            lastLogin: null,
            userRoles: [],
        };
        mockRepo.getUserByEmailAndByVerified.mockResolvedValue(user);
        const token = await authService.login(loginInput, jwtSign);
        expect(token).toBe('token');
    });
    it('throw InvalidCredentialsError when user does not exist', async () => {
        mockRepo.getUserByEmailAndByVerified.mockResolvedValue(undefined);
        await expect(authService.login(loginInput, jwtSign)).rejects.toThrow(
            InvalidCredentialsError,
        );
    });
    it('throw InvalidCredentialsError when wrong password', async () => {
        //@ts-expect-error boolean
        vi.mocked(bcrypt.compare).mockResolvedValue(false);
        await expect(authService.login(loginInput, jwtSign)).rejects.toThrow(
            InvalidCredentialsError,
        );
    });
});
describe('signup', () => {
    let signupInput: SignupBody;
    beforeEach(() => {
        signupInput = { email: 'email@mail.com', password: 'password' };
    });
    it('create new user', async () => {
        mockRepo.getUserByEmail.mockResolvedValue(undefined);
        await authService.signup(signupInput);
        expect(mockRepo.insertUser).toHaveBeenCalledOnce();
        expect(mockMailService.sendVerificationMail).toHaveBeenCalledOnce();
    });
    it('throw UsernameAlreadyExistsError', async () => {
        const user = {
            id: 1,
            userId: 'random-uuid',
            username: 'email@mail.com',
            passwordHash: 'hashed-password',
            createdAt: new Date(),
            updatedAt: new Date(),
            lastLogin: null,
            userRoles: [],
        };
        mockRepo.getUserByEmail.mockResolvedValue(user);
        await expect(authService.signup(signupInput)).rejects.toThrow(
            EmailAlreadyExistsError,
        );
        expect(mockRepo.getUserByEmail).toHaveBeenCalledOnce();
        expect(mockMailService.sendVerificationMail).toHaveBeenCalledTimes(0);
    });
});
describe('verifyEmail', () => {
    it('verify email', async () => {
        const token = 'x'.repeat(64);
        await authService.verifyEmail({ token });
        expect(mockRepo.verifyEmail).toHaveBeenCalledOnce();
    });
    it('throw EmailVerifyTokenNotFoundError', async () => {
        const token = 'x'.repeat(64);
        mockRepo.verifyEmail.mockRejectedValue(
            new EmailVerifyTokenNotFoundError(token),
        );
        await expect(authService.verifyEmail({ token })).rejects.toThrow(
            EmailVerifyTokenNotFoundError,
        );
        expect(mockRepo.verifyEmail).toHaveBeenCalledOnce();
    });
    it('throw EmailVerifyTokenExpiredError', async () => {
        const token = 'x'.repeat(64);
        mockRepo.verifyEmail.mockRejectedValue(
            new EmailVerifyTokenExpiredError(token),
        );
        await expect(authService.verifyEmail({ token })).rejects.toThrow(
            EmailVerifyTokenExpiredError,
        );
        expect(mockRepo.verifyEmail).toHaveBeenCalledOnce();
    });
});
describe('resendVerificationEmail', () => {
    it('resend verification email successful', async () => {
        const email = 'email@mail.com';
        const user = {
            id: 1,
            userId: 'random-uuid',
            username: 'email@mail.com',
            passwordHash: 'hashed-password',
            createdAt: new Date(),
            updatedAt: new Date(),
            lastLogin: null,
            userRoles: [],
        };
        mockRepo.getUserByEmail.mockResolvedValue(user);
        await authService.resendVerificationEmail({ email });
        expect(mockRepo.invalidateVerificationTokens).toHaveBeenCalledOnce();
        expect(mockRepo.insertVerificationMailToken).toHaveBeenCalledOnce();
        expect(mockMailService.sendVerificationMail).toHaveBeenCalledOnce();
    });
    it('user not found by email', async () => {
        mockRepo.getUserByEmail.mockResolvedValue(undefined);
        await authService.resendVerificationEmail({ email: 'email@mail.com' });
        expect(mockRepo.invalidateVerificationTokens).toHaveBeenCalledTimes(0);
        expect(mockRepo.insertVerificationMailToken).toHaveBeenCalledTimes(0);
        expect(mockMailService.sendVerificationMail).toHaveBeenCalledTimes(0);
    });
});
describe('forgotPassword', () => {
    it('forgotPassword email sent successfully', async () => {
        const user = {
            id: 1,
            userId: 'random-uuid',
            username: 'email@mail.com',
            passwordHash: 'hashed-password',
            createdAt: new Date(),
            updatedAt: new Date(),
            lastLogin: null,
            userRoles: [],
        };
        const email = 'email@mail.com';
        mockRepo.getUserByEmailAndByVerified.mockResolvedValue(user);
        await authService.forgotPassword({ email });
        expect(mockRepo.getUserByEmailAndByVerified).toHaveBeenCalledOnce();
        expect(mockRepo.invalidateResetPasswordTokens).toHaveBeenCalledOnce();
        expect(mockRepo.insertResetPasswordToken).toHaveBeenCalledOnce();
        expect(mockMailService.sendPasswordResetToken).toHaveBeenCalledOnce();
    });
    it('user not found by email', async () => {
        mockRepo.getUserByEmailAndByVerified.mockResolvedValue(undefined);
        const email = 'email@mail.com';
        await authService.forgotPassword({ email });
        expect(mockRepo.getUserByEmailAndByVerified).toHaveBeenCalledOnce();
        expect(mockRepo.invalidateResetPasswordTokens).toHaveBeenCalledTimes(0);
        expect(mockRepo.insertResetPasswordToken).toHaveBeenCalledTimes(0);
        expect(mockMailService.sendPasswordResetToken).toHaveBeenCalledTimes(0);
    });
});
describe('reset-password', () => {
    it('resetPassword successful', async () => {
        mockRepo.getUserIdFromPasswordResetToken.mockReturnValue(1);
        await authService.resetPassword({
            password: 'new-password',
            token: 'x'.repeat(64),
        });
        expect(mockRepo.getUserIdFromPasswordResetToken).toHaveBeenCalledOnce();
        expect(mockRepo.resetPassword).toHaveBeenCalledOnce();
    });
    it('resetPassword throw PasswordResetTokenInvalidError', async () => {
        mockRepo.getUserIdFromPasswordResetToken.mockReturnValue(undefined);
        await expect(
            authService.resetPassword({
                password: 'new-password',
                token: 'x'.repeat(64),
            }),
        ).rejects.toThrow(PasswordResetTokenInvalidError);
        expect(mockRepo.getUserIdFromPasswordResetToken).toHaveBeenCalledOnce();
        expect(mockRepo.resetPassword).not.toHaveBeenCalled();
    });
});
