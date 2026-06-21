import {
    EmailAlreadyExistsError,
    EmailVerifyTokenExpiredError,
    EmailVerifyTokenNotFoundError,
    InvalidCredentialsError,
    PasswordResetTokenInvalidError,
    RefreshTokenInvalidError,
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
        if (
            err instanceof InvalidCredentialsError ||
            err instanceof RefreshTokenInvalidError
        ) {
            return res.code(401).send({
                message: err.message,
            });
        }

        if (err instanceof EmailAlreadyExistsError) {
            return res.code(409).send({
                message: err.message,
            });
        }

        if (
            err instanceof EmailVerifyTokenNotFoundError ||
            err instanceof PasswordResetTokenInvalidError
        ) {
            return res.code(404).send({
                message: err.message,
            });
        }

        if (err instanceof EmailVerifyTokenExpiredError) {
            return res.code(400).send({
                message: err.message,
            });
        }

        return res.code(500).send({
            message: 'Internal server error',
        });
    });
});
