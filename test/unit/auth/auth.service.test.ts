import {
    InvalidCredentialsError,
    UsernameAlreadyExistsError,
} from '@/auth/auth.errors.js';
import { createAuthService } from '@/auth/auth.service.js';
import type { LoginBody, SignJwt, SignupBody } from '@/auth/auth.types.js';
import type { AuthService } from '@/auth/auth.types.js';
import bcrypt from 'bcryptjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockRepo = {
    getUserByUsername: vi.fn(),
    insertUser: vi.fn(),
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
    authService = createAuthService(mockRepo);
});

describe('login', () => {
    let loginInput: LoginBody;
    let jwtSign: SignJwt;
    beforeEach(async () => {
        loginInput = { username: 'username', password: 'password' };
        jwtSign = vi.fn(() => 'token');
    });

    it('return jwt token', async () => {
        //@ts-expect-error boolean
        vi.mocked(bcrypt.compare).mockResolvedValue(true);
        const user = {
            id: 1,
            userId: 'random-uuid',
            username: 'username',
            passwordHash: 'hashed-password',
            createdAt: new Date(),
            updatedAt: new Date(),
            lastLogin: null,
            userRoles: [],
        };
        mockRepo.getUserByUsername.mockResolvedValue(user);
        const token = await authService.login(loginInput, jwtSign);
        expect(token).toBe('token');
    });
    it('throw InvalidCredentialsError when user does not exist', async () => {
        mockRepo.getUserByUsername.mockResolvedValue(undefined);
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
        signupInput = { username: 'username', password: 'password' };
    });
    it('create new user', async () => {
        mockRepo.getUserByUsername.mockResolvedValue(undefined);
        await authService.signup(signupInput);
        expect(mockRepo.insertUser).toHaveBeenCalledOnce();
    });
    it('throw UsernameAlreadyExistsError', async () => {
        const user = {
            id: 1,
            userId: 'random-uuid',
            username: 'username',
            passwordHash: 'hashed-password',
            createdAt: new Date(),
            updatedAt: new Date(),
            lastLogin: null,
            userRoles: [],
        };
        mockRepo.getUserByUsername.mockResolvedValue(user);
        await expect(authService.signup(signupInput)).rejects.toThrow(
            UsernameAlreadyExistsError,
        );
        expect(mockRepo.getUserByUsername).toHaveBeenCalledOnce();
    });
});
