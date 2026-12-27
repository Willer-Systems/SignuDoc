"use client";
import { messages as residualMessages } from "@/lib/i18n";


import { messages as localizedMessages } from "../../lib/i18n/index.ts";


import { useState } from "react";

// Part 11 mode. Administrators only. The install's audit trail is in the
// security panel.

const GENERIC_ERROR_MESSAGE = "Something went wrong. Please try again.";

export function Part11Panel({ initialEnabled }: { initialEnabled: boolean }) {
  const enabled = initialEnabled;
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function changeMode(next: boolean) {
    setIsSaving(true);
    setError(null);

    try {
      const response = await fetch("/api/admin/part11", {
        body: JSON.stringify({ enabled: next }),
        headers: { "content-type": "application/json" },
        method: "PUT",
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        part11Mode?: boolean;
      } | null;

      if (!response.ok || typeof payload?.part11Mode !== "boolean") {
        setError(payload?.error ?? GENERIC_ERROR_MESSAGE);
        return;
      }

      // The People list and the retention field depend on the mode.
      window.location.reload();
    } catch {
      setError(GENERIC_ERROR_MESSAGE);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-5 border-t border-(--border) pt-8" id="part11">
      <div className="space-y-2">
        <h3 className="text-lg font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.componentsSettingsPart11Panel.fda21CfrPart11Mode}</h3>
        <p className="max-w-2xl text-sm leading-6 text-(--secondary)">{localizedMessages.extracted.componentsSettingsPart11Panel.forRegulatedRecordsWhileItIs}</p>
        <p className="max-w-2xl text-sm leading-6 text-(--secondary)">{localizedMessages.extracted.componentsSettingsPart11Panel.turningItOnDoesNotBy}</p>
      </div>

      {error ? (
        <div className="notice notice-danger" role="alert">
          {error}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <span className={`pill ${enabled ? "pill-success" : "pill-neutral"}`}>
          {enabled ? residualMessages.residualUi.src_components_settings_part11_panel.m4f6e : residualMessages.residualUi.src_components_settings_part11_panel.m4f6666}
        </span>
        <button
          className={enabled ? "btn-quiet btn-quiet-danger" : "btn-quiet"}
          disabled={isSaving}
          onClick={() => void changeMode(!enabled)}
          type="button"
        >
          {isSaving
            ? residualMessages.residualUi.src_components_settings_part11_panel.m536176696e672e2e2e
            : enabled
              ? residualMessages.residualUi.src_components_settings_part11_panel.m5475726e206f66662050617274203131206d6f6465
              : residualMessages.residualUi.src_components_settings_part11_panel.m5475726e206f6e2050617274203131206d6f6465}
        </button>
      </div>
    </div>
  );
}
