export const buildVerificationMail = (token: string) => {
    return `
    <h2>Verify your email</h2>

    <p>
      Thanks for signing up.
    </p>

    <p>
      Click the link below to verify your email:
    </p>

    <p>
      <a href="https://old-world-manager/auth/v1/verify-email?token=${token}">
        Verify email
      </a>
    </p>

    <p>
      This link expires in 24 hours.
    </p>
    `;
};
