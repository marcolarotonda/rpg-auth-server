import {
    InvalidCredentialsError,
    UsernameAlreadyExistsError,
} from '@/auth/auth.errors.js';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';

export default fp(async (app: FastifyInstance) => {
    app.setErrorHandler((err, req, res) => {
        req.log.error(err);

        if (
            err instanceof Error &&
            'code' in err &&
            err.code === 'FST_ERR_VALIDATION'
        ) {
            return res.code(400).send({
                message: err.message,
            });
        }
        if (err instanceof InvalidCredentialsError) {
            return res.code(401).send({
                message: err.message,
            });
        }

        if (err instanceof UsernameAlreadyExistsError) {
            return res.code(409).send({
                message: err.message,
            });
        }

        return res.code(500).send({
            message: 'Internal server error',
        });
    });
});
