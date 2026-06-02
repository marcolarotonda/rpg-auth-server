import {
    EmailAlreadyExistsError,
    InvalidCredentialsError,
    PasswordResetTokenInvalidError,
    RefreshTokenInvalidError,
} from '@/auth/auth.errors.js';
import type {
    AuthService,
    ForgotPasswordBody,
    JwtAccessClaims,
    LoginBody,
    LoginResponse,
    RefreshResponse,
    ResendVerificationBody,
    ResetPasswordBody,
    SignJwtAccess,
    SignJwtRefresh,
    SignupBody,
    VerifyEmailQuery,
    VerifyJwtRefresh,
} from '@/auth/auth.types.js';
import type { UserWithRoles } from '@/db/types.js';
import type { UserRepo } from '@/db/user.repo.types.js';
import type { MailService } from '@/mail/mail.types.js';
import bcrypt from 'bcryptjs';
import { createHash, randomBytes, randomUUID } from 'node:crypto';

export function createAuthService(
    userRepo: UserRepo,
    mailService: MailService,
): AuthService {
    return {
        login: async (
            loginInput: LoginBody,
            jwtSignAccess: SignJwtAccess,
            jwtSignRefresh: SignJwtRefresh,
        ): Promise<LoginResponse> => {
            const { email: email, password } = loginInput;
            const user = await userRepo.getUserByEmailAndByVerified(
                email,
                true,
            );
            if (!user || !(await verifyPassword(password, user.passwordHash))) {
                throw new InvalidCredentialsError();
            }
            const dto = toJwtClaims(user);
            const accessToken = jwtSignAccess(dto);
            const jti = randomUUID();
            const refreshToken = jwtSignRefresh(user.userId, jti);
            const newRefreshToken = {
                userId: user.id,
                jti: jti,
                expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            };
            await userRepo.insertRefreshToken(newRefreshToken);
            return { accessToken, refreshToken };
        },
        signup: async (signupInput: SignupBody): Promise<void> => {
            const { email: email, password } = signupInput;
            const user = await userRepo.getUserByEmail(email);
            if (user) {
                throw new EmailAlreadyExistsError(email);
            }
            const newUser = {
                userId: randomUUID().toString(),
                email: email,
                passwordHash: await encryptPassword(password),
            };
            const rawToken = randomBytes(32).toString('hex');
            const hashToken = encryptToken(rawToken);
            const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
            const newVerificationMail = {
                tokenHash: hashToken,
                expiresAt: expiresAt,
            };
            await userRepo.insertUser(newUser, newVerificationMail);
            await mailService.sendVerificationMail(email, rawToken);
        },
        verifyEmail: async (
            verifyEmailInput: VerifyEmailQuery,
        ): Promise<void> => {
            const rawToken = verifyEmailInput.token;
            const hashedToken = encryptToken(rawToken);
            await userRepo.verifyEmail(hashedToken);
        },
        resendVerificationEmail: async (
            resendVerificationEmailInput: ResendVerificationBody,
        ): Promise<void> => {
            const email = resendVerificationEmailInput.email;
            const user = await userRepo.getUserByEmail(email);
            if (!user) {
                return;
            }
            await userRepo.invalidateVerificationTokens(user.id);
            const rawToken = randomBytes(32).toString('hex');
            const hashToken = encryptToken(rawToken);
            const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
            const newVerificationMail = {
                tokenHash: hashToken,
                expiresAt: expiresAt,
            };
            await userRepo.insertVerificationMailToken(
                user.id,
                newVerificationMail,
            );
            await mailService.sendVerificationMail(email, rawToken);
        },
        forgotPassword: async (
            forgotPasswordInput: ForgotPasswordBody,
        ): Promise<void> => {
            const email = forgotPasswordInput.email;
            const user = await userRepo.getUserByEmailAndByVerified(
                email,
                true,
            );
            if (!user) {
                return;
            }
            await userRepo.invalidateResetPasswordTokens(user.id);
            const rawToken = randomBytes(32).toString('hex');
            const hashToken = encryptToken(rawToken);
            const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
            const newPasswordResetToken = {
                tokenHash: hashToken,
                expiresAt: expiresAt,
            };
            await userRepo.insertResetPasswordToken(
                user.id,
                newPasswordResetToken,
            );
            await mailService.sendPasswordResetToken(email, rawToken);
        },
        resetPassword: async (
            resetPasswordInput: ResetPasswordBody,
        ): Promise<void> => {
            const { token, password } = resetPasswordInput;
            const hashToken = encryptToken(token);
            const userId =
                await userRepo.getUserIdFromPasswordResetToken(hashToken);
            if (!userId) {
                throw new PasswordResetTokenInvalidError(token);
            }
            const hashedPassword = await encryptPassword(password);
            await userRepo.resetPassword(userId, hashedPassword);
        },
        refreshToken: async (
            token: string,
            jwtSignAccess: SignJwtAccess,
            jwtSignRefresh: SignJwtRefresh,
            jwtVerifyRefresh: VerifyJwtRefresh,
        ): Promise<RefreshResponse> => {
            const jti = jwtVerifyRefresh(token).jti;
            const email = await userRepo.getUserEmailByRefreshToken(jti);
            if (!email) {
                throw new RefreshTokenInvalidError(token);
            }
            await userRepo.revokeRefreshToken(jti);
            const user = await userRepo.getUserByEmailAndByVerified(
                email,
                true,
            );
            if (!user) {
                throw new RefreshTokenInvalidError(token);
            }
            const dto = toJwtClaims(user);
            const accessToken = jwtSignAccess(dto);
            const newJti = randomUUID();
            const refreshToken = jwtSignRefresh(user.userId, newJti);
            const newRefreshToken = {
                userId: user.id,
                jti: newJti,
                expiresAt: new Date(Date.now() + 30 * 60 * 60 * 1000),
            };
            await userRepo.insertRefreshToken(newRefreshToken);
            return { accessToken, refreshToken };
        },
        logout: async (
            refreshToken: string,
            jwtVerifyRefresh: VerifyJwtRefresh,
        ): Promise<void> => {
            const jti = jwtVerifyRefresh(refreshToken).jti;
            await userRepo.revokeRefreshToken(jti);
        },
    };
}

function toJwtClaims(user: UserWithRoles): JwtAccessClaims {
    return {
        userId: user.userId,
        email: user.email,
        roles: user.userRoles.map((userRole) => userRole.role.roleKey),
    };
}

async function encryptPassword(password: string): Promise<string> {
    return await bcrypt.hash(password, 10);
}

function encryptToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
}

async function verifyPassword(
    password: string,
    hash: string,
): Promise<boolean> {
    return await bcrypt.compare(password, hash);
}
