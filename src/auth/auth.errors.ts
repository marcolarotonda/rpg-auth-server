export class InvalidCredentialsError extends Error {
    constructor() {
        super(`invalid credentials`);
        this.name = 'InvalidCredentialsError';
    }
}

export class EmailAlreadyExistsError extends Error {
    constructor(email: string) {
        super(`email ${email} already registered`);
        this.name = 'EmailAlreadyExistsError';
    }
}

export class EmailVerifyTokenNotFoundError extends Error {
    constructor(token: string) {
        super(`token ${token} not found`);
        this.name = 'EmailVerifyTokenNotFoundError';
    }
}

export class EmailVerifyTokenExpiredError extends Error {
    constructor(token: string) {
        super(`token ${token} expired`);
        this.name = 'EmailVerifyTokenExpiredError';
    }
}

export class PasswordResetTokenInvalidError extends Error {
    constructor(token: string) {
        super(`token ${token} expired or already used`);
        this.name = 'PasswordResetTokenInvalidError';
    }
}

export class RefreshTokenInvalidError extends Error {
    constructor(jti?: string) {
        super(
            jti
                ? `refresh token ${jti} is invalid`
                : 'refresh token is invalid',
        );
        this.name = 'RefreshTokenInvalidError';
    }
}
