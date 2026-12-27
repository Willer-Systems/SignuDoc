import { messages } from "./i18n/index.ts";

// What the Two-step sign-in panel in Settings shows for an account. Kept
// apart from the React component so every account kind (password-only,
// SSO-only, and accounts with both) can be tested without a browser.

export type TwoFactorPanelInput = {
  enabled: boolean;
  /** Whether the account has a password stored here (credential account). */
  hasPassword: boolean;
  productName: string;
  /** Whether the organization requires two-step sign-in for password accounts. */
  required: boolean;
  /** Configured identity provider name (SSO_NAME), if any. */
  ssoProviderName?: string | null;
};

export type TwoFactorPanelView =
  | {
      canDisable: false;
      canManage: false;
      description: string;
      mode: "sso-only";
      statusLabel: typeof messages.auth.twoFactorView.managedByProvider;
      statusTone: "neutral";
    }
  | {
      canDisable: boolean;
      canManage: true;
      description: string;
      mode: "password";
      statusLabel: typeof messages.auth.twoFactorView.off | typeof messages.auth.twoFactorView.on;
      statusTone: "neutral" | "success";
    };

function formatSsoProviderQualifier(
  ssoProviderName: string | null | undefined,
): string {
  const trimmed = ssoProviderName?.trim() ?? "";

  if (trimmed.length === 0 || trimmed.toLowerCase() === "single sign-on") {
    return "";
  }

  return ` (${trimmed})`;
}

/**
 * Decides the badge, copy and controls for the Two-step sign-in panel.
 *
 * Two-step sign-in here protects password sign-in and requires the account's
 * password to turn on, change or turn off. An account with no password here
 * signs in through the organization's identity provider, which handles its
 * own second step and is exempt from the organization's password two-step
 * sign-in requirement.
 */
export function describeTwoFactorPanel({
  enabled,
  hasPassword,
  productName,
  required,
  ssoProviderName,
}: TwoFactorPanelInput): TwoFactorPanelView {
  if (!hasPassword) {
    const providerQualifier = formatSsoProviderQualifier(ssoProviderName);
    const requirementNote = required
      ? messages.auth.twoFactorView.ssoRequirementNote
      : "";

    return {
      canDisable: false,
      canManage: false,
      description: messages.auth.twoFactorView.ssoDescription(providerQualifier, productName, requirementNote),
      mode: "sso-only",
      statusLabel: messages.auth.twoFactorView.managedByProvider,
      statusTone: "neutral",
    };
  }

  return {
    canDisable: enabled && !required,
    canManage: true,
    description: messages.auth.twoFactorView.passwordDescription(productName, required ? messages.auth.twoFactorView.passwordRequirementNote : ""),
    mode: "password",
    statusLabel: enabled ? messages.auth.twoFactorView.on : messages.auth.twoFactorView.off,
    statusTone: enabled ? "success" : "neutral",
  };
}
