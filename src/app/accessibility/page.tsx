import { messages as localizedMessages } from "../../lib/i18n/index.ts";
import type { Metadata } from "next";

import { LegalInlineText } from "@/components/layout/legal-inline-text";
import { PublicDocumentShell } from "@/components/layout/public-document-shell";
import { requireHostedMode } from "@/lib/hosted-pages";
import { buildLegalContactParts } from "@/lib/legal";
import { findPublicSupportAddress } from "@/lib/public-contact";

export const metadata: Metadata = {
  description:
    localizedMessages.extracted.appAccessibilityPage.readSignudocSAccessibilityStatementCurrent,
  title: localizedMessages.extracted.appAccessibilityPage.accessibilityStatementSignudoc,
};

export default async function AccessibilityPage() {
  await requireHostedMode();

  const supportAddress = await findPublicSupportAddress();

  return (
    <PublicDocumentShell
      description={localizedMessages.extracted.appAccessibilityPage.signudocIsCommittedToImprovingAccessibility}
      lastUpdated="March 25, 2026"
      title={localizedMessages.extracted.appAccessibilityPage.accessibilityStatement}
    >
      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appAccessibilityPage.commitment}</h2>
        <p>{localizedMessages.extracted.appAccessibilityPage.weWantSignudocToBeUsable}</p>
        <p>{localizedMessages.extracted.appAccessibilityPage.signudocIsStillALaunchStage}</p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appAccessibilityPage.whatCurrentlyWorksBest}</h2>
        <ul className="list-disc space-y-2 pl-6">
          <li>{localizedMessages.extracted.appAccessibilityPage.accountCreationLogInDashboardSettings}</li>
          <li>{localizedMessages.extracted.appAccessibilityPage.theSigningExperienceUsesKeyboardFocusable}</li>
          <li>{localizedMessages.extracted.appAccessibilityPage.statusMessagesButtonsAndFormLabels}</li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appAccessibilityPage.knownLimitations}</h2>
        <ul className="list-disc space-y-2 pl-6">
          <li>{localizedMessages.extracted.appAccessibilityPage.thePdfPreviewIsRenderedOn}</li>
          <li>{localizedMessages.extracted.appAccessibilityPage.senderSideDocumentPreparationCurrentlyRelies}</li>
          <li>{localizedMessages.extracted.appAccessibilityPage.someUploadedPdfsMayContainScanned}</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appAccessibilityPage.alternativeAssistance}</h2>
        <p>
          <LegalInlineText
            parts={buildLegalContactParts(
              "accessibility_assistance",
              supportAddress,
            )}
          />{" "}{localizedMessages.extracted.appAccessibilityPage.tellUsWhatPartOfThe}</p>
        <p>{localizedMessages.extracted.appAccessibilityPage.dependingOnTheSituationWeMay}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appAccessibilityPage.standardsAndOngoingWork}</h2>
        <p>{localizedMessages.extracted.appAccessibilityPage.weUseWcag22Level}</p>
        <p>{localizedMessages.extracted.appAccessibilityPage.ourNearTermFocusIncludesImproving}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appAccessibilityPage.feedback}</h2>
        <p>
          <LegalInlineText
            parts={buildLegalContactParts(
              "accessibility_feedback",
              supportAddress,
            )}
          />
        </p>
      </section>
    </PublicDocumentShell>
  );
}
