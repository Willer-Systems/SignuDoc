import { messages as localizedMessages } from "../../../lib/i18n/index.ts";
import type { Metadata } from "next";

import { PublicDocumentShell } from "@/components/layout/public-document-shell";
import { RenewDownloadButton } from "@/components/downloads/renew-download-button";

export const metadata: Metadata = {
  robots: { follow: false, index: false },
  title: localizedMessages.extracted.appDownloadTokenPage.downloadLinkExpired,
};

type ExpiredDownloadPageProps = {
  params: Promise<{ token: string }>;
};

export default async function ExpiredDownloadPage({
  params,
}: ExpiredDownloadPageProps) {
  const { token } = await params;

  return (
    <PublicDocumentShell
      description={localizedMessages.extracted.appDownloadTokenPage.downloadLinksWorkForALimited}
      title={localizedMessages.extracted.appDownloadTokenPage.thisDownloadLinkHasExpired}
    >
      <div className="mx-auto w-full max-w-[52rem]">
        <RenewDownloadButton token={token} />
      </div>
    </PublicDocumentShell>
  );
}
