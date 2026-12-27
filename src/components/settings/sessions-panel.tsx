"use client";
import { messages as residualMessages } from "@/lib/i18n";


import { messages as localizedMessages } from "../../lib/i18n/index.ts";


import { useState } from "react";

import { ShellButton } from "@/components/shared/form-shell";

// Ends every session this account has, on every device, this one included.
export function SessionsPanel() {
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signOutEverywhere() {
    setIsBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/revoke-sessions", {
        body: "{}",
        headers: { "content-type": "application/json" },
        method: "POST",
      });

      if (!response.ok) {
        setError("Something went wrong. Please try again.");
        return;
      }

      window.location.assign("/login");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="panel p-6 sm:p-8">
      <div className="space-y-5">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.componentsSettingsSessionsPanel.signedInDevices}</h2>
        <p className="max-w-2xl text-sm leading-6 text-(--secondary)">{localizedMessages.extracted.componentsSettingsSessionsPanel.ifYouSignedInOnA}</p>
        {error ? (
          <p className="notice notice-danger" role="alert">
            {error}
          </p>
        ) : null}
        <ShellButton
          className="w-fit"
          loading={isBusy}
          onClick={() => void signOutEverywhere()}
          variant="secondary"
        >
          {isBusy ? residualMessages.residualUi.src_components_settings_sessions_panel.m5369676e696e67206f75742e2e2e : residualMessages.residualUi.src_components_settings_sessions_panel.m5369676e206f75742065766572797768657265}
        </ShellButton>
      </div>
    </div>
  );
}
