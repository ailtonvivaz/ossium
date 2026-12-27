# Callback configuration

The application uses Better Auth and optional OAuth providers. Configure each provider's callback URL for the environment's `NEXT_PUBLIC_APP_URL`. The exact routes are implemented under `app/api/auth/` and `app/api/user/`.

Use a separate preview origin and credentials for testing. There are no payment or GitHub Selfbot callbacks in the current application.
