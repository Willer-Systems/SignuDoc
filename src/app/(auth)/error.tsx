"use client";

import { StatusPanel } from "@/components/shared/status-panel";
import { messages } from "@/lib/i18n";

export default function AuthError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="w-full max-w-[520px]">
      <StatusPanel
        description={messages.auth.pageStatus.errorDescription}
        footer={
          <button
            className="btn-quiet min-h-11 px-5"
            onClick={reset}
            type="button"
          >
            {messages.auth.pageStatus.tryAgain}
          </button>
        }
        title={messages.auth.pageStatus.errorTitle}
        tone="error"
      />
    </div>
  );
}
