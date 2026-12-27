import { messages } from "../i18n/index.ts";

// Error messages for single sign-on redirects back to /login?error=<code>.
// Kept free of server-only imports so both client components and unit tests
// can use it directly.

export type PasswordSignInMode = "fallback" | "off" | "on";

/** What the sign-in page says for an ?error= the provider callback sent. */
export function describeSsoError(
  code: string,
  options?: { passwordSignIn?: PasswordSignInMode },
): string {
  switch (code) {
    case "signup_closed":
    case "signup_domain_not_allowed":
      return messages.auth.sso.signupNotAllowed;
    case "access_denied":
      return messages.auth.sso.cancelled;
    case "email_not_found":
      return messages.auth.sso.emailNotFound;
    case "account_not_linked":
    case "unable_to_link_account":
    case "email_not_verified":
      return (options?.passwordSignIn ?? "on") === "on"
        ? messages.auth.sso.emailNotVerifiedWithPassword
        : messages.auth.sso.emailNotVerifiedWithoutPassword;
    case "account_already_linked_to_different_user":
      return messages.auth.sso.accountAlreadyLinked;
    default:
      return messages.auth.sso.unexpectedError;
  }
}
