import { RefreshTokenInvalidError } from '@/auth/auth.errors.js';
import {
    forgotPasswordSchema,
    loginSchema,
    logoutSchema,
    meSchema,
    publicKeySchema,
    refreshSchema,
    resendVerificationSchema,
    resetPasswordSchema,
    signupSchema,
    verifyEmailSchema,
} from '@/auth/auth.schema.js';
import type { JwtAccessClaims, JwtRefreshClaims } from '@/auth/auth.types.js';
import { JWT_VERIFY_OPTIONS, REFRESH_TOKEN_TYP } from '@/plugins/jwt.js';
import type { CookieSerializeOptions } from '@fastify/cookie';
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import type { FastifyInstance } from 'fastify';

const authRoutes = async (app: FastifyInstance) => {
    const typedApp = app.withTypeProvider<TypeBoxTypeProvider>();
    const jwtSignAccess = (payload: JwtAccessClaims) =>
        typedApp.signAccessToken(payload);
    const jwtSignRefresh = (userId: string, jti: string) =>
        typedApp.signRefreshToken(userId, jti);
    /** Accepts only refresh tokens: an access token or a forged one is a 401, not a 500. */
    const jwtVerifyRefresh = (token: string): JwtRefreshClaims => {
        try {
            return typedApp.jwt.verify<JwtRefreshClaims>(token, {
                ...JWT_VERIFY_OPTIONS,
                checkTyp: REFRESH_TOKEN_TYP,
                requiredClaims: ['iss', 'sub', 'jti'],
            });
        } catch {
            throw new RefreshTokenInvalidError();
        }
    };

    typedApp.post('/login', loginSchema, async (req, res) => {
        const { accessToken, refreshToken } = await typedApp.authService.login(
            req.body,
            jwtSignAccess,
            jwtSignRefresh,
        );
        res.setCookie('refreshToken', refreshToken, refreshTokenOptions())
            .code(200)
            .send({ accessToken });
    });

    typedApp.post('/refresh', refreshSchema, async (req, res) => {
        const oldRefreshToken = req.cookies.refreshToken;
        if (!oldRefreshToken) {
            res.code(401).send({ message: 'refreshToken cookie required' });
        } else {
            const { accessToken, refreshToken } =
                await typedApp.authService.refreshToken(
                    oldRefreshToken,
                    jwtSignAccess,
                    jwtSignRefresh,
                    jwtVerifyRefresh,
                );
            res.setCookie('refreshToken', refreshToken, refreshTokenOptions())
                .code(200)
                .send({ accessToken });
        }
    });

    typedApp.post('/signup', signupSchema, async (req, res) => {
        await typedApp.authService.signup(req.body);
        res.code(201).send({ message: 'User created' });
    });

    typedApp.post('/verify-email', verifyEmailSchema, async (req, res) => {
        const { token } = req.body;
        await typedApp.authService.verifyEmail({ token });
        res.code(200).send({ message: 'Email verified' });
    });

    typedApp.post(
        '/resend-verification',
        resendVerificationSchema,
        async (req, res) => {
            const { email } = req.body;
            await typedApp.authService.resendVerificationEmail({ email });
            res.code(200).send({
                message: 'If a user exists, a verification email will be sent',
            });
        },
    );

    typedApp.post(
        '/forgot-password',
        forgotPasswordSchema,
        async (req, res) => {
            const { email } = req.body;
            await typedApp.authService.forgotPassword({ email });
            res.code(200).send({
                message:
                    'If a user exists, an email with a reset link will be sent',
            });
        },
    );

    typedApp.post('/reset-password', resetPasswordSchema, async (req, res) => {
        const { token, password } = req.body;
        await typedApp.authService.resetPassword({ token, password });
        res.code(200).send({ message: 'Password reset completed' });
    });

    typedApp.get('/public-key', publicKeySchema, async (_, res) => {
        res.code(200).send({ publicKey: typedApp.publicKey });
    });

    typedApp.patch('/logout', logoutSchema, async (req, res) => {
        const refreshToken = req.cookies.refreshToken;
        if (!refreshToken) {
            res.code(204).send(null);
        } else {
            await typedApp.authService.logout(refreshToken, jwtVerifyRefresh);
            res.clearCookie('refreshToken', {
                path: '/auth/v1',
            })
                .code(204)
                .send(null);
        }
    });

    typedApp.get('/me', meSchema, async (req, res) => {
        res.code(200).send(req.user);
    });
};

function refreshTokenOptions(): CookieSerializeOptions {
    return {
        httpOnly: true,
        secure: true,
        sameSite: 'strict',
        path: '/auth/v1',
        maxAge: 30 * 24 * 60 * 60,
    };
}
export default authRoutes;
