import { Type } from 'typebox';

export const LoginBodySchema = Type.Object({
    username: Type.String({
        minLength: 3,
    }),

    password: Type.String({
        minLength: 8,
    }),
});

const LoginResponseSchema = Type.Object({
    token: Type.String(),
});

const MessageSchema = Type.Object({
    message: Type.String(),
});

export const SignupBodySchema = Type.Object({
    username: Type.String({
        minLength: 3,
        maxLength: 32,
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
