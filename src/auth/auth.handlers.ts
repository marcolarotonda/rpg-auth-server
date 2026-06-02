import type { FastifyReply, FastifyRequest } from 'fastify';

export const authenticate = async (
    req: FastifyRequest,
    res: FastifyReply,
): Promise<void> => {
    try {
        await req.jwtVerify();
    } catch {
        res.code(401).send();
    }
};
