
import { messages as coverageMessages } from "../../lib/i18n/index.ts";
import { messages as localizedMessages } from "../../lib/i18n/index.ts";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { PublicDocumentShell } from "@/components/layout/public-document-shell";
import { STALE_DRAFT_RETENTION_DAYS } from "@/lib/retention";
import { ServiceConfigurationError } from "@/lib/services/service-config";
import {
  getSettings,
  resolveSettings,
  type ResolvedSettings,
} from "@/lib/settings";
import { resolveSignerPrivacyPage } from "@/lib/signer-privacy";
import { isHostedMode } from "@/lib/utils/env";

export const metadata: Metadata = {
  description: localizedMessages.extracted.appSignerPrivacyPage.howYourInformationIsUsedWhen,
  title: localizedMessages.extracted.appSignerPrivacyPage.privacyNoticeForSigners,
};

async function loadSignerPrivacySettings(): Promise<ResolvedSettings> {
  try {
    return await getSettings();
  } catch (error) {
    if (error instanceof ServiceConfigurationError) {
      return resolveSettings(null);
    }

    throw error;
  }
}

// A GDPR Article 13 notice for signers, built from the install's settings.
// Shown in the footer when the organization has not linked its own privacy
// policy. The organization remains the controller and should check it.
export default async function SignerPrivacyPage() {
  await connection();

  if (isHostedMode()) {
    redirect("/privacy");
  }

  const settings = await loadSignerPrivacySettings();
  const resolved = resolveSignerPrivacyPage(settings);

  if (resolved.kind === "redirect") {
    redirect(resolved.destination);
  }

  const { notice } = resolved;

  return (
    <PublicDocumentShell
      description={notice.description}
      lastUpdated="2026-11-13"
      title={localizedMessages.extracted.appSignerPrivacyPage.privacyNoticeForSigners}
    >
      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appSignerPrivacyPage.whoIsResponsible}</h2>
        <p>
          {notice.organizationSubject}{localizedMessages.extracted.appSignerPrivacyPage.isResponsibleForYourInformationThe}{" "}
          {notice.contact ? (
            <>{localizedMessages.extracted.appSignerPrivacyPage.contactThemAt}{" "}
              <a className="underline" href={notice.contact.href}>
                {notice.contact.address}
              </a>
              .
            </>
          ) : (
            coverageMessages.coverageUi.src_app_signer_privacy_page.m436f6e74616374207468656d207468726f7567682074686520706572736f6e2077686f2073656e7420796f752074686520646f63756d656e742e
          )}
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appSignerPrivacyPage.whatIsCollected}</h2>
        <ul className="list-disc space-y-2 pl-6">
          <li>{localizedMessages.extracted.appSignerPrivacyPage.yourNameAndEmailAddressGiven}</li>
          <li>{localizedMessages.extracted.appSignerPrivacyPage.whatYouEnterYourSignatureOr}</li>
          <li>{localizedMessages.extracted.appSignerPrivacyPage.evidenceOfSigningWhenYouOpened}</li>
          <li>{localizedMessages.extracted.appSignerPrivacyPage.recordsOfTheEmailsSentTo}</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appSignerPrivacyPage.whyAndOnWhatBasis}</h2>
        <p>{localizedMessages.extracted.appSignerPrivacyPage.toLetYouReviewAndSign}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appSignerPrivacyPage.whoElseHandlesIt}</h2>
        <p>{notice.processors}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appSignerPrivacyPage.howLongItIsKept}</h2>
        <p>
          {notice.retention}{localizedMessages.extracted.appSignerPrivacyPage.unsentDraftsAreDeletedAfter}{" "}
          {String(STALE_DRAFT_RETENTION_DAYS)}{localizedMessages.extracted.appSignerPrivacyPage.daysWithoutChanges}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appSignerPrivacyPage.yourRights}</h2>
        <p>{notice.rights}</p>
      </section>
    </PublicDocumentShell>
  );
}
