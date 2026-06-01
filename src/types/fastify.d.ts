import type { AuthService, JwtClaims } from '@/auth/auth.types.ts';

declare module 'fastify' {
    interface FastifyInstance {
        authService: AuthService;
        publicKey: string;
        apiPrefix: string;
        signAccessToken: (payload: JwtClaims) => string;
        signRefreshToken: (userId: string, jti: string) => string;
    }
}
