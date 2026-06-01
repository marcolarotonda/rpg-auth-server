import type {
    NewRefreshToken,
    NewResetPasswordToken,
    NewUser,
    NewVerificationMail,
    UserWithRoles,
} from '@/db/types.js';

export type UserRepo = {
    getUserByEmail: (email: string) => Promise<UserWithRoles | undefined>;
    getUserByEmailAndByVerified: (
        email: string,
        verified: boolean,
    ) => Promise<UserWithRoles | undefined>;
    insertUser: (
        newUser: NewUser,
        newVerificationMail: NewVerificationMail,
    ) => Promise<void>;
    verifyEmail: (token: string) => Promise<void>;
    invalidateVerificationTokens: (userId: number) => Promise<void>;
    insertVerificationMailToken: (
        userId: number,
        newVerificationMail: NewVerificationMail,
    ) => Promise<void>;
    insertResetPasswordToken: (
        userId: number,
        newResetPasswordToken: NewResetPasswordToken,
    ) => Promise<void>;
    invalidateResetPasswordTokens: (userId: number) => Promise<void>;
    getUserIdFromPasswordResetToken: (
        token: string,
    ) => Promise<number | undefined>;
    resetPassword: (userId: number, newPasswordHash: string) => Promise<void>;
    insertRefreshToken: (newRefreshToken: NewRefreshToken) => Promise<void>;
    revokeRefreshToken: (jti: string) => Promise<void>;
    getUserEmailByRefreshToken: (jti: string) => Promise<string | undefined>;
};
