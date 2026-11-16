import { ACCESS_TOKEN_TYP, JWT_VERIFY_OPTIONS } from '@/plugins/jwt.js';
import type { FastifyReply, FastifyRequest } from 'fastify';

/**
 * Accepts only access tokens: the jwt plugin checks signature, algorithm and issuer, the
 * header `typ` rules out refresh tokens, and the claims must all be there.
 */
export const authenticate = async (
    req: FastifyRequest,
    res: FastifyReply,
): Promise<void> => {
    try {
        await req.jwtVerify({
            ...JWT_VERIFY_OPTIONS,
            checkTyp: ACCESS_TOKEN_TYP,
            requiredClaims: ['iss', 'userId', 'email', 'roles'],
        });
    } catch {
        return res.code(401).send();
    }
};
