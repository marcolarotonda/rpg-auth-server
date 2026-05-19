import {
    InvalidCredentialsError,
    UsernameAlreadyExistsError,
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
            const { username, password } = loginInput;
            const user = await userRepo.getUserByUsername(username);
            if (!user || !(await verifyPassword(password, user.passwordHash))) {
                throw new InvalidCredentialsError();
            }
            const dto = toJwtClaims(user);
            const token = jwtSign(dto);
            return token;
        },
        signup: async (signupInput: SignupBody): Promise<void> => {
            const { username, password } = signupInput;
            const user = await userRepo.getUserByUsername(username);
            if (user) {
                throw new UsernameAlreadyExistsError(username);
            }
            const newUser = {
                userId: randomUUID().toString(),
                username: username,
                passwordHash: await encryptPassword(password),
            };
            await userRepo.insertUser(newUser);
        },
    };
}

function toJwtClaims(user: UserWithRoles): JwtClaims {
    return {
        userId: user.userId,
        username: user.username,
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
