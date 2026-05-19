import { loginSchema, signupSchema } from '@/auth/auth.schema.js';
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
};

export default authRoutes;
