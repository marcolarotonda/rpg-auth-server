import type { AuthService } from '@/db/types.ts';

declare module 'fastify' {
    interface FastifyInstance {
        authService: AuthService;
    }
}
