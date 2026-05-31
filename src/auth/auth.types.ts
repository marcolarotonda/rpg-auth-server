import type {
    ForgotPasswordBodySchema,
    LoginBodySchema,
    ResendVerificationBodySchema,
    ResetPasswordBodySchema,
    SignupBodySchema,
    VerifyEmailQuerySchema,
} from '@/auth/auth.schema.js';
import type Type from 'typebox';

export type JwtClaims = {
    userId: string;
    email: string;
    roles: string[];
};

export type SignJwt = (payload: JwtClaims) => string;

export type LoginBody = Type.Static<typeof LoginBodySchema>;
export type SignupBody = Type.Static<typeof SignupBodySchema>;
export type VerifyEmailQuery = Type.Static<typeof VerifyEmailQuerySchema>;
export type ResendVerificationBody = Type.Static<
    typeof ResendVerificationBodySchema
>;
export type ForgotPasswordBody = Type.Static<typeof ForgotPasswordBodySchema>;
export type ResetPasswordBody = Type.Static<typeof ResetPasswordBodySchema>;

export type AuthService = {
    login: (loginInput: LoginBody, jwtSign: SignJwt) => Promise<string>;
    signup: (signupInput: SignupBody) => Promise<void>;
    verifyEmail: (verifyEmailInput: VerifyEmailQuery) => Promise<void>;
    resendVerificationEmail: (
        resendVerificationEmailInput: ResendVerificationBody,
    ) => Promise<void>;
    forgotPassword: (forgotPasswordInput: ForgotPasswordBody) => Promise<void>;
    resetPassword: (resetPasswordInput: ResetPasswordBody) => Promise<void>;
};
