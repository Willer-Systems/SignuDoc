"use client";

import { messages as localizedMessages } from "../../lib/i18n/index.ts";


import { StatusPanel } from "@/components/shared/status-panel";

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <StatusPanel
      description={localizedMessages.extracted.appAppError.somethingWentWrongWhileLoadingThis}
      footer={
        <button
          className="btn-quiet min-h-11 px-5"
          onClick={reset}
          type="button"
        >{localizedMessages.extracted.appAppError.tryAgain}</button>
      }
      title={localizedMessages.extracted.appAppError.weCouldnTLoadThisPage}
      tone="error"
    />
  );
}
