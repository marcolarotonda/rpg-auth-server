import type { NewUser, UserWithRoles } from '@/db/types.js';

export type UserRepo = {
    getUserByEmail: (username: string) => Promise<UserWithRoles | undefined>;
    insertUser: (newUser: NewUser) => Promise<void>;
};
