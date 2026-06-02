import type { JwtAccessClaims } from '@/auth/auth.types.js';
import fp from 'fastify-plugin';

export default fp(async (app) => {
    app.decorate('signAccessToken', (payload: JwtAccessClaims) => {
        return app.jwt.sign(payload, {
            expiresIn: '15m',
            algorithm: 'RS256',
            iss: 'old-world-authenticator',
        });
    });
    app.decorate('signRefreshToken', (userId: string, jti: string) => {
        return app.jwt.sign(
            {
                sub: userId,
                jti: jti,
                type: 'refresh',
            },
            {
                expiresIn: '30d',
                algorithm: 'RS256',
                iss: 'old-world-authenticator',
            },
        );
    });
});
