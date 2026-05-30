import type { Resend } from 'resend';

export type MailService = {
    sendVerificationMail: (to: string, token: string) => Promise<void>;
};

export type MailOptions = {
    resendClient: Resend;
    from: string;
};
