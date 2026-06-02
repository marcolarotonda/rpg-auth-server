import type { AuthService, JwtAccessClaims } from '@/auth/auth.types.ts';

declare module 'fastify' {
    interface FastifyInstance {
        authService: AuthService;
        publicKey: string;
        apiPrefix: string;
        signAccessToken: (payload: JwtAccessClaims) => string;
        signRefreshToken: (userId: string, jti: string) => string;
    }
}
