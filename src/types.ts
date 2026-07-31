import type { AuthService } from '@/auth/auth.types.js';
import type { DbContainer } from '@/db/types.js';
import type { UserRepo } from '@/db/user.repo.types.js';

export type Config = {
    serverPort: number;
    databaseUrl: string;
    resendApiKey: string;
    resendMail: string;
    apiPrefix: string;
    frontendUrl: string;
    pathPrivateKey: string;
    pathPublicKey: string;
};
export type Container = {
    dbContainer: DbContainer;
    userRepo: UserRepo;
    authService: AuthService;
    privateKey: string;
    publicKey: string;
    apiPrefix: string;
    frontendUrl: string;
};
