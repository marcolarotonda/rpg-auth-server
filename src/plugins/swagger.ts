import swagger from '@fastify/swagger';
import swaggerUI from '@fastify/swagger-ui';
import fp from 'fastify-plugin';

export default fp(async (app) => {
    app.register(swagger, {
        openapi: {
            info: {
                title: 'Auth API',
                description: 'User auth service',
                version: '1.0.0',
            },
        },
    });

    app.register(swaggerUI, {
        routePrefix: '/docs',
    });
});
