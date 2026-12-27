"use client";

import { messages as localizedMessages } from "../../lib/i18n/index.ts";


import { StatusPanel } from "@/components/shared/status-panel";

export default function CanvasError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <StatusPanel
        description={localizedMessages.extracted.appCanvasError.somethingWentWrongWhileOpeningThis}
        footer={
          <button
            className="btn-quiet min-h-11 px-5"
            onClick={reset}
            type="button"
          >{localizedMessages.extracted.appCanvasError.reloadCanvas}</button>
        }
        title={localizedMessages.extracted.appCanvasError.weCouldnTOpenThisDocument}
        tone="error"
      />
    </div>
  );
}
