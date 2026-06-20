export const buildVerificationMail = (token: string, frontendUrl: string) => {
    return `
    <h2>Verify your email</h2>

    <p>
      Thanks for signing up.
    </p>

    <p>
      Click the link below to verify your email:
    </p>

    <p>
      <a href="${frontendUrl}/verify-email?token=${token}">
        Verify email
      </a>
    </p>

    <p>
      This link expires in 24 hours.
    </p>
    `;
};
export const buildResetPasswordMail = (token: string, frontendUrl: string) => {
    return `
    <h2>Reset your password</h2>

    <p>
      We received a request to reset your password.
    </p>

    <p>
      Click the link below to choose a new password:
    </p>

    <p>
      <a href="${frontendUrl}/reset-password?token=${token}">
        Reset password
      </a>
    </p>

    <p>
      This link expires in 30 minutes.
    </p>

    <p>
      If you didn't request a password reset, you can safely ignore this email.
    </p>
    `;
};
