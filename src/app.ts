import authRoutes from '@/auth/auth.routes.js';
import authTokens from '@/plugins/auth-tokens.js';
import errorHandler from '@/plugins/error-handler.js';
import jwt from '@/plugins/jwt.js';
import swagger from '@/plugins/swagger.js';
import type { Container } from '@/types.js';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import Fastify from 'fastify';

export default function build(container: Container, opts = {}) {
    console.log('building application...');
    const app = Fastify(opts);

    app.decorate('authService', container.authService);
    app.decorate('publicKey', container.publicKey);
    app.decorate('apiPrefix', container.apiPrefix);

    app.register(swagger);
    app.register(cookie);
    app.register(jwt, {
        privateKey: container.privateKey,
        publicKey: container.publicKey,
    });
    app.register(authTokens);
    app.register(errorHandler);

    app.register(cors, {
        origin: container.frontendUrl,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
        allowedHeaders: ['Authorization', 'Content-Type'],
        credentials: true,
    });
    app.register(authRoutes, {
        prefix: container.apiPrefix,
    });

    return app;
}
