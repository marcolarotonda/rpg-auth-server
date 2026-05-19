import type { LoginBodySchema, SignupBodySchema } from '@/auth/auth.schema.js';
import type Type from 'typebox';

export type JwtClaims = {
    userId: string;
    username: string;
    roles: string[];
};

export type SignJwt = (payload: JwtClaims) => string;

export type LoginBody = Type.Static<typeof LoginBodySchema>;
export type SignupBody = Type.Static<typeof SignupBodySchema>;

export type AuthService = {
    login: (loginInput: LoginBody, jwtSign: SignJwt) => Promise<string>;
    signup: (signupInput: SignupBody) => Promise<void>;
};
