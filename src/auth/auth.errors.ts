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
