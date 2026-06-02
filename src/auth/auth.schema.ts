import { authenticate } from '@/auth/auth.handlers.js';
import { Type } from 'typebox';

export const LoginBodySchema = Type.Object({
    email: Type.String({
        format: 'email',
    }),

    password: Type.String({
        minLength: 8,
    }),
});

const LoginResponseSchema = Type.Object({
    accessToken: Type.String(),
});

const MessageSchema = Type.Object({
    message: Type.String(),
});

export const SignupBodySchema = Type.Object({
    email: Type.String({
        format: 'email',
    }),

    password: Type.String({
        minLength: 8,
        maxLength: 255,
    }),
});

export const loginSchema = {
    schema: {
        body: LoginBodySchema,
        response: {
            200: LoginResponseSchema,
            400: MessageSchema,
            401: MessageSchema,
            500: MessageSchema,
        },
    },
};

export const signupSchema = {
    schema: {
        body: SignupBodySchema,
        response: {
            201: MessageSchema,
            400: MessageSchema,
            409: MessageSchema,
            500: MessageSchema,
        },
    },
};

export const VerifyEmailQuerySchema = Type.Object({
    token: Type.String({ minLength: 64, maxLength: 64 }),
});

export const verifyEmailSchema = {
    schema: {
        querystring: VerifyEmailQuerySchema,
        response: {
            200: MessageSchema,
            400: MessageSchema,
            404: MessageSchema,
            500: MessageSchema,
        },
    },
};

export const ResendVerificationBodySchema = Type.Object({
    email: Type.String({
        format: 'email',
    }),
});

export const resendVerificationSchema = {
    schema: {
        body: ResendVerificationBodySchema,
        response: {
            200: MessageSchema,
            400: MessageSchema,
            500: MessageSchema,
        },
    },
};

export const ForgotPasswordBodySchema = Type.Object({
    email: Type.String({
        format: 'email',
    }),
});

export const forgotPasswordSchema = {
    schema: {
        body: ForgotPasswordBodySchema,
        response: {
            200: MessageSchema,
            400: MessageSchema,
            500: MessageSchema,
        },
    },
};

export const ResetPasswordBodySchema = Type.Object({
    token: Type.String({ minLength: 64, maxLength: 64 }),
    password: Type.String({ minLength: 8 }),
});

export const resetPasswordSchema = {
    schema: {
        body: ResetPasswordBodySchema,
        response: {
            200: MessageSchema,
            400: MessageSchema,
            500: MessageSchema,
        },
    },
};

const PublicKeyResponseSchema = Type.Object({
    publicKey: Type.String(),
});
export const publicKeySchema = {
    schema: {
        response: {
            200: PublicKeyResponseSchema,
        },
    },
};

export const RefreshTokenSchema = Type.Object({
    refreshToken: Type.String(),
});

const RefreshResponseSchema = Type.Object({
    accessToken: Type.String(),
});

export const refreshSchema = {
    schema: {
        cookies: RefreshTokenSchema,
        response: {
            200: RefreshResponseSchema,
            401: MessageSchema,
            500: MessageSchema,
        },
    },
};

export const logoutSchema = {
    schema: {
        cookies: RefreshTokenSchema,
        response: {
            204: Type.Null(),
            500: MessageSchema,
        },
    },
};

export const MeResponseSchema = Type.Object({
    userId: Type.String({ format: 'uuid' }),
    email: Type.String({ format: 'email' }),
    roles: Type.Array(Type.String()),
});
export const meSchema = {
    preHandler: [authenticate],
    schema: {
        headers: Type.Object({
            authorization: Type.String(),
        }),
        response: {
            200: MeResponseSchema,
            401: MessageSchema,
            500: MessageSchema,
        },
    },
};
