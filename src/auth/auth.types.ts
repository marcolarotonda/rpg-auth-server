import type {
    ForgotPasswordBodySchema,
    LoginBodySchema,
    ResendVerificationBodySchema,
    ResetPasswordBodySchema,
    SignupBodySchema,
    VerifyEmailQuerySchema,
} from '@/auth/auth.schema.js';
import type Type from 'typebox';

export type JwtAccessClaims = {
    userId: string;
    email: string;
    roles: string[];
};

export type SignJwtAccess = (payload: JwtAccessClaims) => string;
export type SignJwtRefresh = (userId: string, jti: string) => string;
export type JwtRefreshClaims = {
    sub: string;
    jti: string;
    type: 'refresh';
};
export type VerifyJwtRefresh = (token: string) => JwtRefreshClaims;
export type VerifyJwtAcces = (token: string) => JwtAccessClaims;

export type LoginBody = Type.Static<typeof LoginBodySchema>;
export type SignupBody = Type.Static<typeof SignupBodySchema>;
export type VerifyEmailQuery = Type.Static<typeof VerifyEmailQuerySchema>;
export type ResendVerificationBody = Type.Static<
    typeof ResendVerificationBodySchema
>;
export type ForgotPasswordBody = Type.Static<typeof ForgotPasswordBodySchema>;
export type ResetPasswordBody = Type.Static<typeof ResetPasswordBodySchema>;

export type LoginResponse = {
    accessToken: string;
    refreshToken: string;
};
export type RefreshResponse = {
    accessToken: string;
    refreshToken: string;
};

export type AuthService = {
    login: (
        loginInput: LoginBody,
        jwtSignAccess: SignJwtAccess,
        jwtSignRefresh: SignJwtRefresh,
    ) => Promise<LoginResponse>;
    signup: (signupInput: SignupBody) => Promise<void>;
    verifyEmail: (verifyEmailInput: VerifyEmailQuery) => Promise<void>;
    resendVerificationEmail: (
        resendVerificationEmailInput: ResendVerificationBody,
    ) => Promise<void>;
    forgotPassword: (forgotPasswordInput: ForgotPasswordBody) => Promise<void>;
    resetPassword: (resetPasswordInput: ResetPasswordBody) => Promise<void>;
    refreshToken: (
        jti: string,
        jwtSignAccess: SignJwtAccess,
        jwtSignRefresh: SignJwtRefresh,
        jwtVerifyRefresh: VerifyJwtRefresh,
    ) => Promise<RefreshResponse>;
    logout: (
        refreshToken: string,
        jwtVerifyRefresh: VerifyJwtRefresh,
    ) => Promise<void>;
};
