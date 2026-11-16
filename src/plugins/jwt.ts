import jwt, { type VerifyOptions } from '@fastify/jwt';
import fp from 'fastify-plugin';

/** Issuer of every token signed here: the other services only accept tokens with this `iss`. */
export const JWT_ISSUER = 'old-world-authenticator';

/**
 * Header `typ` of access tokens (RFC 9068). Access and refresh tokens are signed with the same
 * key and issuer: verifiers set `checkTyp` so a refresh token (valid 30 days, header `typ` jwt)
 * is never accepted as an access token, nor an access token as a refresh token.
 */
export const ACCESS_TOKEN_TYP = 'at+jwt';
export const REFRESH_TOKEN_TYP = 'jwt';

/**
 * Checks every token signed here must pass. A local `jwt.verify(token, options)` replaces these
 * instead of merging them, so callers spread them in. Each caller also lists its own
 * `requiredClaims`, always with `iss`: fast-jwt skips `allowedIss` on a token without `iss`.
 */
export const JWT_VERIFY_OPTIONS = {
    algorithms: ['RS256'],
    allowedIss: JWT_ISSUER,
} satisfies Partial<VerifyOptions>;

export default fp(
    async (app, opts: { privateKey: string; publicKey: string }) => {
        app.register(jwt, {
            secret: {
                private: opts.privateKey,
                public: opts.publicKey,
            },
            verify: { ...JWT_VERIFY_OPTIONS, requiredClaims: ['iss'] },
        });
    },
);
