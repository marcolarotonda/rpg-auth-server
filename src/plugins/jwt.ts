import jwt from '@fastify/jwt';
import fp from 'fastify-plugin';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

export default fp(async (app) => {
    const filename = fileURLToPath(import.meta.url);
    const dirname = path.dirname(filename);

    app.register(jwt, {
        secret: {
            private: fs.readFileSync(
                path.join(dirname, '../../certs/private.key'),
            ),
            public: fs.readFileSync(
                path.join(dirname, '../../certs/public.key'),
            ),
        },
        sign: {
            algorithm: 'RS256',
            iss: 'old-world-authenticator',
            expiresIn: '6h',
        },
    });
});
