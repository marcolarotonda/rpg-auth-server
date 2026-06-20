import {
    buildResetPasswordMail,
    buildVerificationMail,
} from '@/mail/mail.html.js';
import type { MailOptions, MailService } from '@/mail/mail.types.js';

export function createMailService(options: MailOptions): MailService {
    return {
        sendVerificationMail: async (
            to: string,
            token: string,
        ): Promise<void> => {
            await options.resendClient.emails.send({
                from: options.from,
                to: to,
                subject: 'Verify your email',
                html: buildVerificationMail(token, options.frontendUrl),
            });
        },
        sendPasswordResetToken: async (
            to: string,
            token: string,
        ): Promise<void> => {
            await options.resendClient.emails.send({
                from: options.from,
                to: to,
                subject: 'Reset your password',
                html: buildResetPasswordMail(token, options.frontendUrl),
            });
        },
    };
}
