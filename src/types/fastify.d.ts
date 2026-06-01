import type { AuthService } from '@/auth/auth.types.ts';

declare module 'fastify' {
    interface FastifyInstance {
        authService: AuthService;
        publicKey: string;
        apiPrefix: string;
    }
}
