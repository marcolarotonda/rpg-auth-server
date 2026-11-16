import type { JwtAccessClaims } from '@/auth/auth.types.js';
import {
    ACCESS_TOKEN_TYP,
    JWT_ISSUER,
    REFRESH_TOKEN_TYP,
} from '@/plugins/jwt.js';
import fp from 'fastify-plugin';

export default fp(async (app) => {
    app.decorate('signAccessToken', (payload: JwtAccessClaims) => {
        return app.jwt.sign(payload, {
            expiresIn: '15m',
            algorithm: 'RS256',
            iss: JWT_ISSUER,
            header: { alg: 'RS256', typ: ACCESS_TOKEN_TYP },
        });
    });
    app.decorate('signRefreshToken', (userId: string, jti: string) => {
        return app.jwt.sign(
            {
                sub: userId,
                jti: jti,
            },
            {
                expiresIn: '30d',
                algorithm: 'RS256',
                iss: JWT_ISSUER,
                header: { alg: 'RS256', typ: REFRESH_TOKEN_TYP },
            },
        );
    });
});
