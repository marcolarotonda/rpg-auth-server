import {
    forgotPasswordSchema,
    loginSchema,
    publicKeySchema,
    resendVerificationSchema,
    resetPasswordSchema,
    signupSchema,
    verifyEmailSchema,
} from '@/auth/auth.schema.js';
import type { JwtClaims } from '@/auth/auth.types.js';
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import type { FastifyInstance } from 'fastify';

const authRoutes = async (app: FastifyInstance) => {
    const typedApp = app.withTypeProvider<TypeBoxTypeProvider>();
    const jwtSign = (payload: JwtClaims) => typedApp.jwt.sign(payload);

    typedApp.post('/login', loginSchema, async (req, res) => {
        const token = await typedApp.authService.login(req.body, jwtSign);
        return res.code(200).send({ token: token });
    });

    typedApp.post('/signup', signupSchema, async (req, res) => {
        await typedApp.authService.signup(req.body);
        return res.code(201).send({ message: 'User created' });
    });
    typedApp.post('/verify-email', verifyEmailSchema, async (req, res) => {
        const { token } = req.query;
        await typedApp.authService.verifyEmail({ token });
        return res.code(200).send({ message: 'Email verified' });
    });
    typedApp.post(
        '/resend-verification',
        resendVerificationSchema,
        async (req, res) => {
            const { email } = req.body;
            await typedApp.authService.resendVerificationEmail({ email });
            return res.code(200).send({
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
            return res.code(200).send({
                message:
                    'If a user exists, an email with a reset link will be sent',
            });
        },
    );
    typedApp.post('/reset-password', resetPasswordSchema, async (req, res) => {
        const { token, password } = req.body;
        await typedApp.authService.resetPassword({ token, password });
        return res.code(200).send({ message: 'Password reset completed' });
    });
    typedApp.get('/public-key', publicKeySchema, async (_, res) => {
        res.code(200).send({ publicKey: typedApp.publicKey });
    });
};

export default authRoutes;
