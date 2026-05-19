export class InvalidCredentialsError extends Error {
    constructor() {
        super(`invalid credentials`);
        this.name = 'InvalidCredentialsError';
    }
}

export class UsernameAlreadyExistsError extends Error {
    constructor(username: string) {
        super(`username ${username} not available`);
        this.name = 'UsernameAlreadyExistsError';
    }
}
