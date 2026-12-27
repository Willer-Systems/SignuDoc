import { messages as localizedMessages } from "../../lib/i18n/index.ts";
import type { Metadata } from "next";

import { LegalInlineText } from "@/components/layout/legal-inline-text";
import { PublicDocumentShell } from "@/components/layout/public-document-shell";
import { requireHostedMode } from "@/lib/hosted-pages";
import { buildLegalContactParts } from "@/lib/legal";
import { findPublicSupportAddress } from "@/lib/public-contact";

export const metadata: Metadata = {
  description:
    localizedMessages.extracted.appTermsPage.reviewTheTermsThatGovernUse,
  title: localizedMessages.extracted.appTermsPage.termsOfServiceSignudoc,
};

export default async function TermsPage() {
  await requireHostedMode();

  const supportAddress = await findPublicSupportAddress();

  return (
    <PublicDocumentShell
      description={localizedMessages.extracted.appTermsPage.theseTermsOfServiceGovernYour}
      lastUpdated="March 21, 2026"
      title={localizedMessages.extracted.appTermsPage.termsOfService}
    >
      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appTermsPage.text1Overview}</h2>
        <p>{localizedMessages.extracted.appTermsPage.byCreatingAnAccountUploadingA}</p>
        <p>{localizedMessages.extracted.appTermsPage.signudocProvidesSoftwareForPreparingSending}</p>
        <p>{localizedMessages.extracted.appTermsPage.signudocIsCurrentlyOfferedForUse}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appTermsPage.text2EligibilityAndAuthority}</h2>
        <p>{localizedMessages.extracted.appTermsPage.youMayUseSignudocOnlyIf}</p>
        <p>{localizedMessages.extracted.appTermsPage.youAreAlsoResponsibleForDetermining}</p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appTermsPage.text3PermittedUseAndExcludedDocuments}</h2>
        <p>{localizedMessages.extracted.appTermsPage.signudocIsIntendedForOrdinaryBusiness}</p>
        <p>{localizedMessages.extracted.appTermsPage.youMustNotUseSignudocFor}</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>{localizedMessages.extracted.appTermsPage.willsCodicilsAndTestamentaryTrusts}</li>
          <li>{localizedMessages.extracted.appTermsPage.adoptionDivorceOrOtherMattersOf}</li>
          <li>{localizedMessages.extracted.appTermsPage.courtOrdersCourtNoticesPleadingsOr}</li>
          <li>{localizedMessages.extracted.appTermsPage.noticesOfUtilityCancellationOrTermination}</li>
          <li>{localizedMessages.extracted.appTermsPage.noticesOfDefaultAccelerationRepossessionForeclosure}</li>
          <li>{localizedMessages.extracted.appTermsPage.cancellationOrTerminationOfHealthInsurance}</li>
          <li>{localizedMessages.extracted.appTermsPage.productRecallNoticesOrNoticesOf}</li>
          <li>{localizedMessages.extracted.appTermsPage.documentsRequiredToAccompanyTheTransportation}</li>
          <li>{localizedMessages.extracted.appTermsPage.legallyRequiredConsumerDisclosuresOrOther}</li>
        </ul>
        <p>{localizedMessages.extracted.appTermsPage.ifADocumentFallsIntoA}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appTermsPage.text4SenderResponsibilities}</h2>
        <p>{localizedMessages.extracted.appTermsPage.sendersAreResponsibleForTheContent}</p>
        <p>{localizedMessages.extracted.appTermsPage.youAreResponsibleForMaintainingAccurate}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appTermsPage.text5ElectronicSignaturesAndRecords}</h2>
        <p>{localizedMessages.extracted.appTermsPage.forDocumentsWithinSignudocSPermitted}</p>
        <p>{localizedMessages.extracted.appTermsPage.signudocDoesNotProvideQualifiedElectronic}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appTermsPage.text6AccountSecurityAndAcceptableUse}</h2>
        <p>{localizedMessages.extracted.appTermsPage.youAreResponsibleForSafeguardingYour}</p>
        <p>{localizedMessages.extracted.appTermsPage.youMayNotUseSignudocTo}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appTermsPage.text7ServiceChangesAvailabilityAndRecords}</h2>
        <p>{localizedMessages.extracted.appTermsPage.signudocMayChangeImproveSuspendOr}</p>
        <p>{localizedMessages.extracted.appTermsPage.youShouldDownloadAndRetainYour}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appTermsPage.text8IntellectualPropertyAndYourContent}</h2>
        <p>{localizedMessages.extracted.appTermsPage.asBetweenYouAndSignudocYou}</p>
        <p>{localizedMessages.extracted.appTermsPage.signudocAndItsBrandingSoftwareInterface}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appTermsPage.text9SuspensionTerminationAndAccountClosure}</h2>
        <p>{localizedMessages.extracted.appTermsPage.youMayStopUsingTheService}</p>
        <p>
          <LegalInlineText
            parts={buildLegalContactParts("terms_closure", supportAddress)}
          />{" "}{localizedMessages.extracted.appTermsPage.beforeClosingYourAccountDownloadAny}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appTermsPage.text10Disclaimers}</h2>
        <p>{localizedMessages.extracted.appTermsPage.signudocIsProvidedOnAnAs}</p>
        <p>{localizedMessages.extracted.appTermsPage.signudocDoesNotWarrantThatA}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appTermsPage.text11LimitationOfLiability}</h2>
        <p>{localizedMessages.extracted.appTermsPage.toTheMaximumExtentPermittedBy}</p>
        <p>{localizedMessages.extracted.appTermsPage.toTheMaximumExtentPermittedBy1}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appTermsPage.text12Indemnification}</h2>
        <p>{localizedMessages.extracted.appTermsPage.youWillDefendIndemnifyAndHold}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appTermsPage.text13GoverningLawAndChanges}</h2>
        <p>{localizedMessages.extracted.appTermsPage.exceptWhereApplicableLawRequiresOtherwise}</p>
        <p>{localizedMessages.extracted.appTermsPage.signudocMayUpdateTheseTermsFrom}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appTermsPage.text14Contact}</h2>
        <p>
          <LegalInlineText
            parts={buildLegalContactParts("terms_contact", supportAddress)}
          />
        </p>
      </section>
    </PublicDocumentShell>
  );
}
