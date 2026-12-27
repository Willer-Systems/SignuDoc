import { messages as localizedMessages } from "../../lib/i18n/index.ts";
import type { Metadata } from "next";

import { LegalInlineText } from "@/components/layout/legal-inline-text";
import { PublicDocumentShell } from "@/components/layout/public-document-shell";
import { requireHostedMode } from "@/lib/hosted-pages";
import { buildLegalContactParts } from "@/lib/legal";
import { findPublicSupportAddress } from "@/lib/public-contact";

export const metadata: Metadata = {
  description:
    localizedMessages.extracted.appPrivacyPage.readHowSignudocCollectsUsesShares,
  title: localizedMessages.extracted.appPrivacyPage.privacyPolicySignudoc,
};

export default async function PrivacyPage() {
  await requireHostedMode();

  const privacyAddress = await findPublicSupportAddress();

  return (
    <PublicDocumentShell
      description={localizedMessages.extracted.appPrivacyPage.thisPrivacyPolicyDescribesTheCategories}
      lastUpdated="March 25, 2026"
      title={localizedMessages.extracted.appPrivacyPage.privacyPolicy}
    >
      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appPrivacyPage.text1ScopeAndServiceDesign}</h2>
        <p>{localizedMessages.extracted.appPrivacyPage.signudocIsAUSFocused}</p>
        <p>{localizedMessages.extracted.appPrivacyPage.signudocIsNotIntendedForLegally}</p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appPrivacyPage.text2InformationWeCollect}</h2>
        <p>{localizedMessages.extracted.appPrivacyPage.weMayCollectTheFollowingCategories}</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <strong>{localizedMessages.extracted.appPrivacyPage.accountInformation}</strong>{localizedMessages.extracted.appPrivacyPage.suchAsNameEmailAddressPassword}</li>
          <li>
            <strong>{localizedMessages.extracted.appPrivacyPage.documentAndWorkflowData}</strong>{localizedMessages.extracted.appPrivacyPage.suchAsUploadedPdfsDocumentTitles}</li>
          <li>
            <strong>{localizedMessages.extracted.appPrivacyPage.signerAndSignatureData}</strong>{localizedMessages.extracted.appPrivacyPage.suchAsSignerNamesAndEmail}</li>
          <li>
            <strong>{localizedMessages.extracted.appPrivacyPage.auditAndSecurityData}</strong>{localizedMessages.extracted.appPrivacyPage.suchAsIpAddressBrowserOr}</li>
          <li>
            <strong>{localizedMessages.extracted.appPrivacyPage.supportAndCommunicationsData}</strong>{localizedMessages.extracted.appPrivacyPage.suchAsEmailsYouSendTo}</li>
          <li>
            <strong>{localizedMessages.extracted.appPrivacyPage.cookiesAndLocalState}</strong>{localizedMessages.extracted.appPrivacyPage.suchAsAuthenticationCookiesSessionInformation}</li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appPrivacyPage.text3WhereTheInformationComesFrom}</h2>
        <p>{localizedMessages.extracted.appPrivacyPage.weCollectInformationDirectlyFromYou}</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>{localizedMessages.extracted.appPrivacyPage.createOrUseAnAccount}</li>
          <li>{localizedMessages.extracted.appPrivacyPage.uploadOrSendADocument}</li>
          <li>{localizedMessages.extracted.appPrivacyPage.completeDeclineOrDownloadASigning}</li>
          <li>{localizedMessages.extracted.appPrivacyPage.communicateWithUsByEmailOr}</li>
          <li>{localizedMessages.extracted.appPrivacyPage.browseOrInteractWithTheWebsite}</li>
        </ul>
        <p>{localizedMessages.extracted.appPrivacyPage.weAlsoGenerateInformationAutomaticallyWhen}</p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appPrivacyPage.text4HowWeUseInformation}</h2>
        <p>{localizedMessages.extracted.appPrivacyPage.weMayUseInformationTo}</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>{localizedMessages.extracted.appPrivacyPage.createAndManageAccounts}</li>
          <li>{localizedMessages.extracted.appPrivacyPage.deliverSigningWorkflowsAndCompletedDocument}</li>
          <li>{localizedMessages.extracted.appPrivacyPage.verifyEmailAddressesAndSendTransactional}</li>
          <li>{localizedMessages.extracted.appPrivacyPage.maintainEnvelopeHistoryAuditTrailsAnd}</li>
          <li>{localizedMessages.extracted.appPrivacyPage.preventFraudAbuseAndUnauthorizedAccess}</li>
          <li>{localizedMessages.extracted.appPrivacyPage.respondToSupportPrivacyAndAccessibility}</li>
          <li>{localizedMessages.extracted.appPrivacyPage.complyWithLegalObligationsEnforceAgreements}</li>
          <li>{localizedMessages.extracted.appPrivacyPage.improveTheReliabilitySecurityAndUsability}</li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appPrivacyPage.text5HowWeShareInformation}</h2>
        <p>{localizedMessages.extracted.appPrivacyPage.weMayShareInformationWithService}</p>
        <p>{localizedMessages.extracted.appPrivacyPage.weMayAlsoDiscloseInformationWhen}</p>
        <p>{localizedMessages.extracted.appPrivacyPage.signudocIsNotBuiltAsAn}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appPrivacyPage.text6Retention}</h2>
        <p>{localizedMessages.extracted.appPrivacyPage.unsentDraftEnvelopesAndTheirUploaded}</p>
        <p>{localizedMessages.extracted.appPrivacyPage.completedDeclinedAndVoidedEnvelopesRemain}</p>
        <p>{localizedMessages.extracted.appPrivacyPage.ifYouCloseYourAccountWe}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appPrivacyPage.text7Security}</h2>
        <p>{localizedMessages.extracted.appPrivacyPage.signudocUsesAdministrativeTechnicalAndPhysical}</p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appPrivacyPage.text8YourPrivacyRights}</h2>
        <p>{localizedMessages.extracted.appPrivacyPage.dependingOnWhereYouLiveAnd}</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>{localizedMessages.extracted.appPrivacyPage.knowOrAccessThePersonalInformation}</li>
          <li>{localizedMessages.extracted.appPrivacyPage.requestCorrectionOfInaccurateInformation}</li>
          <li>{localizedMessages.extracted.appPrivacyPage.requestDeletionOfInformationSubjectTo}</li>
          <li>{localizedMessages.extracted.appPrivacyPage.receiveACopyOfCertainInformation}</li>
          <li>{localizedMessages.extracted.appPrivacyPage.withdrawConsentWhereAProcessingActivity}</li>
          <li>{localizedMessages.extracted.appPrivacyPage.beFreeFromDiscriminationForExercising}</li>
        </ul>
        <p>{localizedMessages.extracted.appPrivacyPage.californiaResidentsMayAlsoHaveRights}</p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appPrivacyPage.text9HowToExerciseYourRights}</h2>
        <p>
          <LegalInlineText
            parts={buildLegalContactParts("privacy_rights", privacyAddress)}
          />
        </p>
        <p>{localizedMessages.extracted.appPrivacyPage.weMayAskYouToVerify}</p>
        <p>{localizedMessages.extracted.appPrivacyPage.whereCaliforniaLawAppliesWeAim}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appPrivacyPage.text10CookiesAndLocalStorage}</h2>
        <p>{localizedMessages.extracted.appPrivacyPage.signudocUsesCookiesAndSimilarTechnologies}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appPrivacyPage.text11ChildrenAndInternationalUse}</h2>
        <p>{localizedMessages.extracted.appPrivacyPage.signudocIsNotDirectedToChildren}</p>
        <p>{localizedMessages.extracted.appPrivacyPage.signudocIsOperatedForUS}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.appPrivacyPage.text12ChangesAndContact}</h2>
        <p>{localizedMessages.extracted.appPrivacyPage.weMayUpdateThisPrivacyPolicy}</p>
        <p>
          <LegalInlineText
            parts={buildLegalContactParts("privacy_contact", privacyAddress)}
          />
        </p>
      </section>
    </PublicDocumentShell>
  );
}
