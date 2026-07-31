import jwt from '@fastify/jwt';
import fp from 'fastify-plugin';

export default fp(
    async (app, opts: { privateKey: string; publicKey: string }) => {
        app.register(jwt, {
            secret: {
                private: opts.privateKey,
                public: opts.publicKey,
            },
        });
    },
);
