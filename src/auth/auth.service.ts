import {
    EmailAlreadyExistsError,
    InvalidCredentialsError,
} from '@/auth/auth.errors.js';
import type {
    AuthService,
    JwtClaims,
    LoginBody,
    SignJwt,
    SignupBody,
} from '@/auth/auth.types.js';
import type { UserWithRoles } from '@/db/types.js';
import type { UserRepo } from '@/db/user.repo.types.js';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';

export function createAuthService(userRepo: UserRepo): AuthService {
    return {
        login: async (
            loginInput: LoginBody,
            jwtSign: SignJwt,
        ): Promise<string> => {
            const { email: email, password } = loginInput;
            const user = await userRepo.getUserByEmail(email);
            if (!user || !(await verifyPassword(password, user.passwordHash))) {
                throw new InvalidCredentialsError();
            }
            const dto = toJwtClaims(user);
            const token = jwtSign(dto);
            return token;
        },
        signup: async (signupInput: SignupBody): Promise<void> => {
            const { email: email, password } = signupInput;
            const user = await userRepo.getUserByEmail(email);
            if (user) {
                throw new EmailAlreadyExistsError(email);
            }
            const newUser = {
                userId: randomUUID().toString(),
                email: email,
                passwordHash: await encryptPassword(password),
            };
            await userRepo.insertUser(newUser);
        },
    };
}

function toJwtClaims(user: UserWithRoles): JwtClaims {
    return {
        userId: user.userId,
        email: user.email,
        roles: user.userRoles.map((userRole) => userRole.role.roleKey),
    };
}

async function encryptPassword(password: string): Promise<string> {
    return await bcrypt.hash(password, 10);
}

async function verifyPassword(
    password: string,
    hash: string,
): Promise<boolean> {
    return await bcrypt.compare(password, hash);
}
