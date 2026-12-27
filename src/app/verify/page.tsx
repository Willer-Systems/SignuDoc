import { messages as localizedMessages } from "../../lib/i18n/index.ts";
import type { Metadata } from "next";

import { PublicDocumentShell } from "@/components/layout/public-document-shell";
import { VerifyForm } from "@/components/verify/verify-form";

export const metadata: Metadata = {
  description:
    localizedMessages.extracted.appVerifyPage.checkThatASignedPdfOr,
  title: localizedMessages.extracted.appVerifyPage.verifyADocument,
};

export default function VerifyPage() {
  return (
    <PublicDocumentShell
      description={localizedMessages.extracted.appVerifyPage.checkThatASignedPdfOr1}
      title={localizedMessages.extracted.appVerifyPage.verifyADocument}
    >
      <div className="mx-auto w-full max-w-[52rem] space-y-8">
        <VerifyForm />
        <section className="space-y-3">
          <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appVerifyPage.checkingTheSealInAPdf}</h2>
          <p>{localizedMessages.extracted.appVerifyPage.finishedDocumentsAndCertificatesAlsoCarry}</p>
        </section>
      </div>
    </PublicDocumentShell>
  );
}
