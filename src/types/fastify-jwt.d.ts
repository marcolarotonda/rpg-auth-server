import type { JwtAccessClaims, JwtRefreshClaims } from '@/auth/auth.types.js';
import '@fastify/jwt';

declare module '@fastify/jwt' {
    interface FastifyJWT {
        /** The only two kinds of token signed here: jwt.sign accepts nothing else. */
        payload: JwtAccessClaims | JwtRefreshClaims;
        /** req.user: `authenticate` lets only access tokens through. */
        user: JwtAccessClaims;
    }
}
