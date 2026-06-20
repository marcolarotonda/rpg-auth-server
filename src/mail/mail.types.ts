import type { Resend } from 'resend';

export type MailService = {
    sendVerificationMail: (to: string, token: string) => Promise<void>;
    sendPasswordResetToken: (to: string, token: string) => Promise<void>;
};

export type MailOptions = {
    frontendUrl: string;
    resendClient: Resend;
    from: string;
};
