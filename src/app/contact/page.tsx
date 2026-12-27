import { messages as localizedMessages } from "../../lib/i18n/index.ts";
import type { Metadata } from "next";

import { ContactForm } from "@/components/contact/contact-form";
import { PublicDocumentShell } from "@/components/layout/public-document-shell";
import { requireHostedMode } from "@/lib/hosted-pages";

export const metadata: Metadata = {
  description:
    localizedMessages.extracted.appContactPage.getInTouchWithSignudocFor,
  title: localizedMessages.extracted.appContactPage.contactSignudoc,
};

export default async function ContactPage() {
  await requireHostedMode();

  return (
    <PublicDocumentShell
      description={localizedMessages.extracted.appContactPage.useTheFormBelowForProduct}
      lastUpdated="March 23, 2026"
      title={localizedMessages.extracted.appContactPage.contact}
    >
      <div className="mx-auto w-full max-w-[52rem]">
        <ContactForm />
      </div>
    </PublicDocumentShell>
  );
}
