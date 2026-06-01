import authRoutes from '@/auth/auth.routes.js';
import errorHandler from '@/plugins/error-handler.js';
import jwt from '@/plugins/jwt.js';
import swagger from '@/plugins/swagger.js';
import type { Container } from '@/types.js';
import Fastify from 'fastify';

export default function build(container: Container, opts = {}) {
    console.log('building application...');
    const app = Fastify(opts);

    app.decorate('authService', container.authService);
    app.decorate('publicKey', container.publicKey);
    app.decorate('apiPrefix', container.apiPrefix);

    app.register(swagger);
    app.register(jwt);
    app.register(errorHandler);

    app.register(authRoutes, {
        prefix: container.apiPrefix,
    });

    return app;
}
