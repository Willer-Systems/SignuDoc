"use client";
import { messages as coverageMessages } from "../../lib/i18n/index.ts";

import { messages as residualMessages } from "@/lib/i18n";


import { messages as localizedMessages } from "../../lib/i18n/index.ts";


import { useRouter } from "next/navigation";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";

import { FieldShell, ShellButton } from "@/components/shared/form-shell";
import { ApiKeysPanel } from "@/components/settings/api-keys-panel";
import { BrandingPanel } from "@/components/settings/branding-panel";
import { EmbeddingPanel } from "@/components/settings/embedding-panel";
import { Part11Panel } from "@/components/settings/part11-panel";
import { PeoplePanel } from "@/components/settings/people-panel";
import { SecurityPanel } from "@/components/settings/security-panel";
import { SignerDataPanel } from "@/components/settings/signer-data-panel";
import { TeamsPanel } from "@/components/settings/teams-panel";
import { WebhooksPanel } from "@/components/settings/webhooks-panel";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  CUSTOM_DISCLOSURE_LEGAL_NOTE,
  CUSTOM_DISCLOSURE_NOTICE,
  tidyDisclosureText,
} from "@/lib/consent-disclosure-notice";
import type { EmailDnsRecord, EmailStatus } from "@/lib/email-status";
import type {
  OrganizationSettingsField,
  OrganizationSettingsView,
} from "@/lib/organization-settings";
import type { SignupMode } from "@/lib/signup-policy";

// The administrator's part of Settings: what the install is called, who can
// sign up, where email comes from, and whether email works yet.

const GENERIC_ERROR_MESSAGE = "Something went wrong. Please try again.";
const RESEND_DOMAINS_URL = "https://resend.com/domains";
const RESEND_MARKETPLACE_URL = "https://vercel.com/marketplace/resend";

type OrganizationSettingsProps = {
  initialSettings: OrganizationSettingsView;
};

type FormErrors = Partial<Record<OrganizationSettingsField, string>>;

type Feedback = {
  message: string;
  tone: "error" | "success";
} | null;

type SettingsResponse = {
  error?: string;
  fieldErrors?: FormErrors;
  settings?: OrganizationSettingsView;
} | null;

type EmailResponse = {
  error?: string;
  status?: EmailStatus;
  test?: { sent: true; to: string } | { sent: false; message: string };
} | null;

type EmailAction = "add_domain" | "recheck" | "send_test";

const consentTimingOptions: Array<{
  atFinish: boolean;
  description: string;
  label: string;
}> = [
  {
    atFinish: false,
    description:
      localizedMessages.extracted.componentsSettingsOrganizationSettings.signersAgreeBeforeTheDocumentOpens,
    label: localizedMessages.extracted.componentsSettingsOrganizationSettings.beforeTheySeeTheDocument,
  },
  {
    atFinish: true,
    description:
      localizedMessages.extracted.componentsSettingsOrganizationSettings.signersOpenTheDocumentStraightAway,
    label: localizedMessages.extracted.componentsSettingsOrganizationSettings.whenTheyFinishSigning,
  },
];

const signupModeOptions: Array<{
  description: string;
  label: string;
  value: SignupMode;
}> = [
  {
    description:
      localizedMessages.extracted.componentsSettingsOrganizationSettings.onlyPeopleWhoseEmailAddressIs,
    label: localizedMessages.extracted.componentsSettingsOrganizationSettings.peopleAtMyOrganization,
    value: "domains",
  },
  {
    description: localizedMessages.extracted.componentsSettingsOrganizationSettings.nobodyNewCanCreateAnAccount,
    label: "Nobody",
    value: "closed",
  },
  {
    description: localizedMessages.extracted.componentsSettingsOrganizationSettings.anyoneWhoFindsThisSiteCan,
    label: "Anyone",
    value: "open",
  },
];

export function OrganizationSettings({
  initialSettings,
}: OrganizationSettingsProps) {
  const router = useRouter();
  const [values, setValues] = useState(initialSettings);
  const [errors, setErrors] = useState<FormErrors>({});
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [isSaving, setIsSaving] = useState(false);
  // Bumped after a save, so the email panel looks again: a new sender
  // address means a different domain to check.
  const [emailRevision, setEmailRevision] = useState(0);
  // The disclosure as last saved, to tell whether a save changes it.
  const [savedConsentDisclosure, setSavedConsentDisclosure] = useState(
    initialSettings.consentDisclosure,
  );
  const [isDisclosureNoticeOpen, setIsDisclosureNoticeOpen] = useState(false);

  function handleChange(field: OrganizationSettingsField) {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const nextValue = event.target.value;

      setValues((currentValues) => ({ ...currentValues, [field]: nextValue }));
      setErrors((currentErrors) => ({ ...currentErrors, [field]: undefined }));
      setFeedback(null);
    };
  }

  function setConsentDisclosure(consentDisclosure: string) {
    setValues((currentValues) => ({ ...currentValues, consentDisclosure }));
    setErrors((currentErrors) => ({
      ...currentErrors,
      consentDisclosure: undefined,
    }));
    setFeedback(null);
  }

  function handleBrandColorChange(brandColor: string) {
    setValues((currentValues) => ({ ...currentValues, brandColor }));
    setErrors((currentErrors) => ({ ...currentErrors, brandColor: undefined }));
    setFeedback(null);
  }

  function handleSignupModeChange(signupMode: SignupMode) {
    setValues((currentValues) => ({ ...currentValues, signupMode }));
    setErrors((currentErrors) => ({
      ...currentErrors,
      allowedEmailDomains: undefined,
      signupMode: undefined,
    }));
    setFeedback(null);
  }

  /**
   * Whether saving puts the administrator's own words in place of what
   * signers read now, which needs them to agree to the notice first. Going
   * back to the standard text, or saving the same words again, does not.
   */
  function savingChangesToOwnDisclosure(): boolean {
    const next = tidyDisclosureText(values.consentDisclosure);

    return (
      !values.hosted &&
      next.length > 0 &&
      next !== tidyDisclosureText(values.defaultConsentDisclosure) &&
      next !== tidyDisclosureText(savedConsentDisclosure)
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSaving) {
      return;
    }

    if (savingChangesToOwnDisclosure()) {
      setIsDisclosureNoticeOpen(true);
      return;
    }

    void saveSettings(false);
  }

  async function saveSettings(disclosureNoticeAgreed: boolean) {
    setIsDisclosureNoticeOpen(false);
    setErrors({});
    setFeedback(null);
    setIsSaving(true);

    try {
      const response = await fetch("/api/admin/settings", {
        body: JSON.stringify({
          allowedEmailDomains: values.allowedEmailDomains,
          brandColor: values.brandColor,
          consentAtFinish: values.consentAtFinish,
          consentDisclosure: values.consentDisclosure,
          consentDisclosureAcknowledged: disclosureNoticeAgreed,
          organizationName: values.organizationName,
          privacyUrl: values.privacyUrl,
          retentionDays: values.retentionDays,
          senderAddress: values.senderAddress,
          signupMode: values.signupMode,
          supportAddress: values.supportAddress,
          termsUrl: values.termsUrl,
        }),
        headers: { "content-type": "application/json" },
        method: "PUT",
      });
      const payload = (await response
        .json()
        .catch(() => null)) as SettingsResponse;

      if (!response.ok || !payload?.settings) {
        setErrors(payload?.fieldErrors ?? {});
        setFeedback({
          message: payload?.error ?? GENERIC_ERROR_MESSAGE,
          tone: "error",
        });
        return;
      }

      setValues(payload.settings);
      setSavedConsentDisclosure(payload.settings.consentDisclosure);
      setEmailRevision((revision) => revision + 1);
      setFeedback({ message: "Organization settings saved.", tone: "success" });
      // The header and the accent color come from the layout around this
      // page, which only looks them up again when asked to.
      router.refresh();
    } catch {
      setFeedback({ message: GENERIC_ERROR_MESSAGE, tone: "error" });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section
      className="panel scroll-mt-6 p-6 sm:p-8"
      data-animate="enter"
      data-animate-delay="2"
      id="organization"
    >
      <div className="space-y-8">
        <div className="space-y-2">
          <p className="section-eyebrow">{localizedMessages.extracted.componentsSettingsOrganizationSettings.administrator}</p>
          <h2 className="text-2xl font-extrabold tracking-[-0.03em] text-(--fg)">{localizedMessages.extracted.componentsSettingsOrganizationSettings.organization}</h2>
          <p className="max-w-2xl text-sm leading-6 text-(--secondary)">{localizedMessages.extracted.componentsSettingsOrganizationSettings.theseSettingsApplyToEveryoneWho}</p>
        </div>

        {feedback ? (
          <p
            className={`notice ${
              feedback.tone === "success" ? "notice-success" : "notice-danger"
            }`}
            role={feedback.tone === "error" ? "alert" : "status"}
          >
            {feedback.message}
          </p>
        ) : null}

        <form className="space-y-8" noValidate onSubmit={handleSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <FieldShell
              disabled={isSaving}
              error={errors.organizationName}
              helper={residualMessages.residualUi.src_components_settings_organization_settings.m53686f776e20696e207468652068656164657220616e6420696e20657665727920656d61696c207468697320736974652073656e64732e}
              label={localizedMessages.extracted.componentsSettingsOrganizationSettings.organizationName}
              name="organization-name"
              onChange={handleChange("organizationName")}
              readOnly={false}
              value={values.organizationName}
            />
          </div>

          {/* The hosted service runs under its own name, mark and color. */}
          {!values.hosted ? (
            <BrandingPanel
              brandColor={values.brandColor}
              brandColorError={errors.brandColor}
              disabled={isSaving}
              logoUrl={values.logoUrl}
              onBrandColorChange={handleBrandColorChange}
              onLogoChange={(logoUrl) =>
                setValues((currentValues) => ({ ...currentValues, logoUrl }))
              }
            />
          ) : null}

          <fieldset className="space-y-4 border-t border-(--border) pt-8">
            <legend className="float-left mb-4 w-full text-lg font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.componentsSettingsOrganizationSettings.whoCanCreateAnAccount}</legend>
            <p className="clear-both max-w-2xl text-sm leading-6 text-(--secondary)">
              {values.part11Mode
                ? residualMessages.residualUi.src_components_settings_organization_settings.m50617274203131206d6f6465206973206f6e2c20736f207468697320636f76657273207369676e65727320746f6f2e2041205061727420313120656e76656c6f706520676f6573206f6e6c7920746f20736f6d656f6e65207769746820616e206163636f756e7420686572652077686f7365206964656e7469747920616e2061646d696e6973747261746f722068617320636f6e6669726d656420756e6465722050656f706c652c20736f2063686f6f736520612072756c652074686174206c657473207468652070656f706c6520796f752073656e6420746f20637265617465206f6e652e
                : residualMessages.residualUi.src_components_settings_organization_settings.m546869732069732061626f75742070656f706c652077686f2073656e6420646f63756d656e74732e2050656f706c652077686f206172652073656e74206120646f63756d656e7420746f207369676e20646f6e2774206e65656420616e206163636f756e742e}
            </p>
            <div className="space-y-3">
              {signupModeOptions.map((option) => (
                <label
                  className="flex cursor-pointer items-start gap-3 rounded-2xl bg-(--surface) px-4 py-3.5 ring-2 ring-transparent transition has-[:checked]:bg-(--accent-softer) has-[:checked]:ring-(--accent)"
                  key={option.value}
                >
                  <input
                    checked={values.signupMode === option.value}
                    className="mt-1 size-4 accent-(--accent)"
                    disabled={isSaving}
                    name="signup-mode"
                    onChange={() => handleSignupModeChange(option.value)}
                    type="radio"
                    value={option.value}
                  />
                  <span className="space-y-1">
                    <span className="block text-sm font-bold text-(--fg)">
                      {option.label}
                    </span>
                    <span className="block text-sm leading-6 text-(--secondary)">
                      {option.description}
                    </span>
                  </span>
                </label>
              ))}
            </div>
            {values.signupMode === "domains" || errors.allowedEmailDomains ? (
              <div className="max-w-xl">
                <FieldShell
                  disabled={isSaving}
                  error={errors.allowedEmailDomains}
                  helper={residualMessages.residualUi.src_components_settings_organization_settings.m5365706172617465207365766572616c20646f6d61696e73207769746820636f6d6d61732e}
                  label={localizedMessages.extracted.componentsSettingsOrganizationSettings.emailDomains}
                  name="allowed-email-domains"
                  onChange={handleChange("allowedEmailDomains")}
                  placeholder={localizedMessages.extracted.componentsSettingsOrganizationSettings.yourcompanyCom}
                  readOnly={false}
                  value={values.allowedEmailDomains}
                />
              </div>
            ) : null}
          </fieldset>

          <div className="space-y-5 border-t border-(--border) pt-8">
            <h3 className="text-lg font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.componentsSettingsOrganizationSettings.emailAddresses}</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <FieldShell
                disabled={isSaving || values.senderAddressFromEnv}
                error={errors.senderAddress}
                helper={
                  values.senderAddressFromEnv
                    ? residualMessages.residualUi.src_components_settings_organization_settings.m5365742062792074686520454d41494c5f46524f4d20286f7220524553454e445f46524f4d5f454d41494c2920656e7669726f6e6d656e74207661726961626c652e
                    : coverageMessages.coverageUi.src_components_settings_organization_settings.m546865206164647265737320656d61696c7320636f6d652066726f6d2c206174206120646f6d61696e20796f75206f776e2e204120737562646f6d61696e2073756368206173206e6f74696669636174696f6e73407369676e2e796f7572636f6d70616e792e636f6d206b65657073207468697320736974652773206d61696c2061706172742066726f6d20796f757220657665727964617920656d61696c2e
                }
                label={localizedMessages.extracted.componentsSettingsOrganizationSettings.sendEmailFrom}
                name="sender-address"
                onChange={handleChange("senderAddress")}
                placeholder="sign@yourcompany.com"
                readOnly={values.senderAddressFromEnv}
                type="email"
                value={values.senderAddress}
              />
              <FieldShell
                disabled={isSaving || values.supportAddressFromEnv}
                error={errors.supportAddress}
                helper={
                  values.supportAddressFromEnv
                    ? residualMessages.residualUi.src_components_settings_organization_settings.m5365742062792074686520535550504f52545f454d41494c20656e7669726f6e6d656e74207661726961626c652e
                    : residualMessages.residualUi.src_components_settings_organization_settings.m5768657265207265706c69657320616e64207175657374696f6e732066726f6d207369676e65727320676f2e
                }
                label={localizedMessages.extracted.componentsSettingsOrganizationSettings.supportAddress}
                name="support-address"
                onChange={handleChange("supportAddress")}
                placeholder="help@yourcompany.com"
                readOnly={values.supportAddressFromEnv}
                type="email"
                value={values.supportAddress}
              />
            </div>
          </div>

          {!values.hosted ? (
            <div className="space-y-5 border-t border-(--border) pt-8">
              <div className="space-y-2">
                <h3 className="text-lg font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.componentsSettingsOrganizationSettings.yourTermsAndPrivacyPolicy}</h3>
                <p className="max-w-2xl text-sm leading-6 text-(--secondary)">{localizedMessages.extracted.componentsSettingsOrganizationSettings.optionalLinksToPagesOnYour}</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <FieldShell
                  disabled={isSaving}
                  error={errors.termsUrl}
                  label={localizedMessages.extracted.componentsSettingsOrganizationSettings.termsLink}
                  name="terms-url"
                  onChange={handleChange("termsUrl")}
                  placeholder="https://yourcompany.com/terms"
                  readOnly={false}
                  value={values.termsUrl}
                />
                <FieldShell
                  disabled={isSaving}
                  error={errors.privacyUrl}
                  label={localizedMessages.extracted.componentsSettingsOrganizationSettings.privacyPolicyLink}
                  name="privacy-url"
                  onChange={handleChange("privacyUrl")}
                  placeholder="https://yourcompany.com/privacy"
                  readOnly={false}
                  value={values.privacyUrl}
                />
              </div>
              <p className="max-w-2xl text-sm leading-6 text-(--secondary)">{localizedMessages.extracted.componentsSettingsOrganizationSettings.withoutAPrivacyPolicyLinkSigners}{" "}
                <a
                  className="font-semibold text-(--accent-ink) underline decoration-[rgb(var(--accent-rgb)/0.35)] underline-offset-4"
                  href="/signer-privacy"
                  target="_blank"
                >{localizedMessages.extracted.componentsSettingsOrganizationSettings.aNoticeBuiltFromTheseSettings}</a>{localizedMessages.extracted.componentsSettingsOrganizationSettings.checkThatItIsRightFor}</p>
            </div>
          ) : null}

          {!values.hosted ? (
            <div className="space-y-5 border-t border-(--border) pt-8">
              <div className="space-y-2">
                <h3 className="text-lg font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.componentsSettingsOrganizationSettings.whatSignersAgreeToBeforeSigning}</h3>
                <p className="max-w-2xl text-sm leading-6 text-(--secondary)">{localizedMessages.extracted.componentsSettingsOrganizationSettings.optionalSignersReadThisAndTick}</p>
              </div>
              <Field className="gap-2 text-sm">
                <FieldLabel
                  className="text-[0.8125rem] font-semibold text-(--secondary)"
                  htmlFor="consent-disclosure"
                >{localizedMessages.extracted.componentsSettingsOrganizationSettings.disclosureText}</FieldLabel>
                <Textarea
                  aria-describedby="consent-disclosure-description"
                  aria-invalid={errors.consentDisclosure ? true : undefined}
                  className={
                    errors.consentDisclosure
                      ? "min-h-48 border-(--danger)"
                      : "min-h-48"
                  }
                  disabled={isSaving}
                  id="consent-disclosure"
                  maxLength={6000}
                  name="consent-disclosure"
                  onChange={(event) => setConsentDisclosure(event.target.value)}
                  placeholder={localizedMessages.extracted.componentsSettingsOrganizationSettings.standardText}
                  value={values.consentDisclosure}
                />
                {errors.consentDisclosure ? (
                  <FieldError
                    className="text-xs font-semibold text-(--danger)"
                    id="consent-disclosure-description"
                  >
                    {errors.consentDisclosure}
                  </FieldError>
                ) : (
                  <FieldDescription
                    className="text-xs leading-5 text-(--tertiary)"
                    id="consent-disclosure-description"
                  >{localizedMessages.extracted.componentsSettingsOrganizationSettings.separateParagraphsWithABlankLine}{"{sender}"}{localizedMessages.extracted.componentsSettingsOrganizationSettings.whereTheSenderSNameGoes}{"{contact}"}{localizedMessages.extracted.componentsSettingsOrganizationSettings.whereTheAddressToWriteTo}</FieldDescription>
                )}
                <p className="text-xs leading-5 text-(--secondary)">
                  {CUSTOM_DISCLOSURE_LEGAL_NOTE}
                </p>
              </Field>
              <div className="flex flex-wrap gap-3">
                <ShellButton
                  disabled={isSaving}
                  onClick={() =>
                    setConsentDisclosure(values.defaultConsentDisclosure)
                  }
                  variant="secondary"
                >{localizedMessages.extracted.componentsSettingsOrganizationSettings.startFromTheStandardText}</ShellButton>
                {values.consentDisclosure.length > 0 ? (
                  <ShellButton
                    disabled={isSaving}
                    onClick={() => setConsentDisclosure("")}
                    variant="ghost"
                  >{localizedMessages.extracted.componentsSettingsOrganizationSettings.useTheStandardText}</ShellButton>
                ) : null}
              </div>
              <fieldset className="space-y-3">
                <legend className="mb-3 text-[0.8125rem] font-semibold text-(--secondary)">{localizedMessages.extracted.componentsSettingsOrganizationSettings.whenSignersAgree}</legend>
                {consentTimingOptions.map((option) => (
                  <label
                    className="flex cursor-pointer items-start gap-3 rounded-2xl bg-(--surface) px-4 py-3.5 ring-2 ring-transparent transition has-[:checked]:bg-(--accent-softer) has-[:checked]:ring-(--accent)"
                    key={option.label}
                  >
                    <input
                      checked={values.consentAtFinish === option.atFinish}
                      className="mt-1 size-4 accent-(--accent)"
                      disabled={isSaving}
                      name="consent-timing"
                      onChange={() => {
                        setValues((currentValues) => ({
                          ...currentValues,
                          consentAtFinish: option.atFinish,
                        }));
                        setFeedback(null);
                      }}
                      type="radio"
                      value={option.atFinish ? "at-finish" : "before-viewing"}
                    />
                    <span className="space-y-1">
                      <span className="block text-sm font-bold text-(--fg)">
                        {option.label}
                      </span>
                      <span className="block text-sm leading-6 text-(--secondary)">
                        {option.description}
                      </span>
                    </span>
                  </label>
                ))}
              </fieldset>
            </div>
          ) : null}

          <div className="space-y-5 border-t border-(--border) pt-8">
            <div className="space-y-2">
              <h3 className="text-lg font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.componentsSettingsOrganizationSettings.howLongToKeepFinishedDocuments}</h3>
              <p className="max-w-2xl text-sm leading-6 text-(--secondary)">{localizedMessages.extracted.componentsSettingsOrganizationSettings.optionalAfterThisManyDaysA}</p>
            </div>
            <div className="max-w-xs">
              <FieldShell
                disabled={isSaving || values.part11Mode}
                error={errors.retentionDays}
                helper={
                  values.part11Mode
                    ? residualMessages.residualUi.src_components_settings_organization_settings.m4f6666207768696c652050617274203131206d6f6465206973206f6e3a2074686f7365207265636f726473206172652064656c657465642062792068616e64206f6e6c792e
                    : undefined
                }
                label={localizedMessages.extracted.componentsSettingsOrganizationSettings.daysToKeep}
                name="retention-days"
                onChange={handleChange("retentionDays")}
                placeholder={localizedMessages.extracted.componentsSettingsOrganizationSettings.keepUntilDeleted}
                readOnly={false}
                value={values.retentionDays}
              />
            </div>
          </div>

          <ShellButton className="w-fit" loading={isSaving} type="submit">
            {isSaving ? residualMessages.residualUi.src_components_settings_organization_settings.m536176696e672e2e2e : residualMessages.residualUi.src_components_settings_organization_settings.m53617665206f7267616e697a6174696f6e2073657474696e6773}
          </ShellButton>
        </form>

        {isDisclosureNoticeOpen ? (
          <Dialog
            open
            onOpenChange={(open) => {
              if (!open) {
                setIsDisclosureNoticeOpen(false);
              }
            }}
          >
            <DialogContent
              className="max-h-[calc(100dvh-2rem)] max-w-lg overflow-y-auto sm:p-8"
              showCloseButton={false}
            >
              <DialogHeader className="space-y-3">
                <DialogTitle>{CUSTOM_DISCLOSURE_NOTICE.title}</DialogTitle>
                <DialogDescription asChild>
                  <div className="space-y-3 text-sm leading-6 text-(--secondary)">
                    {CUSTOM_DISCLOSURE_NOTICE.paragraphs.map((paragraph) => (
                      <p key={paragraph.text}>
                        {paragraph.lead ? (
                          <strong className="font-bold text-(--fg)">
                            {paragraph.lead}{" "}
                          </strong>
                        ) : null}
                        {paragraph.text}
                      </p>
                    ))}
                  </div>
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="gap-3 sm:justify-end">
                <ShellButton
                  onClick={() => setIsDisclosureNoticeOpen(false)}
                  variant="secondary"
                >{localizedMessages.extracted.componentsSettingsOrganizationSettings.cancel}</ShellButton>
                <ShellButton onClick={() => void saveSettings(true)}>
                  {CUSTOM_DISCLOSURE_NOTICE.agree}
                </ShellButton>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ) : null}

        <EmailSetupPanel key={emailRevision} />

        {/* The hosted service's accounts are strangers to each other, not
            one organization, so it has no list of them here. */}
        {!values.hosted ? <PeoplePanel part11Mode={values.part11Mode} /> : null}

        {!values.hosted ? <TeamsPanel /> : null}

        {!values.hosted ? (
          <SecurityPanel
            initialRequireTwoFactor={values.requireTwoFactor}
            initialSessionIdleMinutes={values.sessionIdleMinutes}
            initialSessionMaxHours={values.sessionMaxHours}
          />
        ) : null}

        {!values.hosted ? (
          <Part11Panel initialEnabled={values.part11Mode} />
        ) : null}

        {!values.hosted ? <ApiKeysPanel /> : null}

        {!values.hosted ? <WebhooksPanel /> : null}

        {!values.hosted ? <EmbeddingPanel /> : null}

        <SignerDataPanel />
      </div>
    </section>
  );
}

async function fetchEmailStatus(
  signal: AbortSignal,
): Promise<{ error: string; status: null } | { status: EmailStatus }> {
  const response = await fetch("/api/admin/email", { signal });
  const payload = (await response.json().catch(() => null)) as EmailResponse;

  if (!response.ok || !payload?.status) {
    return { error: payload?.error ?? GENERIC_ERROR_MESSAGE, status: null };
  }

  return { status: payload.status };
}

function EmailSetupPanel() {
  const [status, setStatus] = useState<EmailStatus | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<EmailAction | null>(null);
  const [testResult, setTestResult] = useState<Feedback>(null);

  useEffect(() => {
    const controller = new AbortController();

    fetchEmailStatus(controller.signal)
      .then((result) => {
        if (result.status) {
          setLoadError(null);
          setStatus(result.status);
        } else {
          setLoadError(result.error);
        }
      })
      .catch((error: unknown) => {
        // Leaving the page cancels the request; that is not a failure.
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setLoadError(GENERIC_ERROR_MESSAGE);
        }
      });

    return () => controller.abort();
  }, []);

  async function runAction(action: EmailAction) {
    if (pendingAction) {
      return;
    }

    setPendingAction(action);
    setTestResult(null);

    try {
      const response = await fetch("/api/admin/email", {
        body: JSON.stringify({ action }),
        headers: { "content-type": "application/json" },
        method: "POST",
      });
      const payload = (await response
        .json()
        .catch(() => null)) as EmailResponse;

      if (payload?.status) {
        setLoadError(null);
        setStatus(payload.status);
      }

      if (payload?.test) {
        const recipient = payload.test.sent ? payload.test.to : "";
        setTestResult(
          payload.test.sent
            ? {
                message: localizedMessages.extracted.componentsSettingsOrganizationSettings.testEmailSent.replace(
                  "{recipient}",
                  () => recipient,
                ),
                tone: "success",
              }
            : { message: payload.test.message, tone: "error" },
        );
      } else if (!response.ok) {
        setLoadError(payload?.error ?? GENERIC_ERROR_MESSAGE);
      }
    } catch {
      setLoadError(GENERIC_ERROR_MESSAGE);
    } finally {
      setPendingAction(null);
    }
  }

  const summary = status ? describeEmailStatus(status) : null;
  const canSendTest =
    status !== null &&
    status.state !== "missing_key" &&
    status.state !== "capture" &&
    status.state !== "capture_refused" &&
    status.state !== "smtp_incomplete";

  return (
    <div className="space-y-5 border-t border-(--border) pt-8" id="email-setup">
      <h3 className="text-lg font-extrabold tracking-[-0.02em] text-(--fg)">{localizedMessages.extracted.componentsSettingsOrganizationSettings.emailSetup}</h3>

      {loadError ? (
        <p className="notice notice-danger" role="alert">
          {loadError}
        </p>
      ) : null}

      {!summary ? (
        loadError ? null : (
          <p className="text-sm text-(--secondary)">{localizedMessages.extracted.componentsSettingsOrganizationSettings.checkingEmail}</p>
        )
      ) : (
        <div
          className={`space-y-2 rounded-2xl px-5 py-4 ${
            summary.ready ? "bg-(--success-soft)" : "bg-(--surface)"
          }`}
          data-email-state={status?.state}
        >
          <p className="text-sm font-bold text-(--fg)">{summary.title}</p>
          {summary.lines.map((line) => (
            <p className="text-sm leading-6 text-(--secondary)" key={line}>
              {line}
            </p>
          ))}
          {summary.steps ? (
            <ol className="list-decimal space-y-2 pl-5 text-sm leading-6 text-(--secondary) marker:font-semibold marker:text-(--fg)">
              {summary.steps.map((step) => (
                <li key={step.text}>
                  {step.text}
                  {step.link ? (
                    <>
                      {" "}
                      <a
                        className="font-semibold text-(--accent-ink) underline underline-offset-4"
                        href={step.link.href}
                        rel="noreferrer"
                        target="_blank"
                      >
                        {step.link.label}
                      </a>
                    </>
                  ) : null}
                </li>
              ))}
            </ol>
          ) : null}
        </div>
      )}

      {status?.state === "domain_pending" ? (
        <DnsRecordsTable domain={status.domain} records={status.records} />
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {status?.state === "domain_missing" ? (
          <ShellButton
            disabled={pendingAction !== null}
            loading={pendingAction === "add_domain"}
            onClick={() => void runAction("add_domain")}
          >
            {pendingAction === "add_domain"
              ? residualMessages.residualUi.src_components_settings_organization_settings.m416464696e672e2e2e
              : `Set up ${status.domain}`}
          </ShellButton>
        ) : null}
        {status?.state === "domain_pending" ? (
          <ShellButton
            disabled={pendingAction !== null}
            loading={pendingAction === "recheck"}
            onClick={() => void runAction("recheck")}
          >
            {pendingAction === "recheck" ? residualMessages.residualUi.src_components_settings_organization_settings.m436865636b696e672e2e2e : residualMessages.residualUi.src_components_settings_organization_settings.m436865636b20444e53207265636f726473}
          </ShellButton>
        ) : null}
        {canSendTest ? (
          <ShellButton
            disabled={pendingAction !== null}
            loading={pendingAction === "send_test"}
            onClick={() => void runAction("send_test")}
            variant="secondary"
          >
            {pendingAction === "send_test"
              ? residualMessages.residualUi.src_components_settings_organization_settings.m53656e64696e672e2e2e
              : residualMessages.residualUi.src_components_settings_organization_settings.m53656e64206d652061207465737420656d61696c}
          </ShellButton>
        ) : null}
        {status?.state === "restricted_key" ||
        status?.state === "error" ||
        status?.state === "test_sender" ? (
          <ShellButton href={RESEND_DOMAINS_URL} variant="ghost">{localizedMessages.extracted.componentsSettingsOrganizationSettings.openResend}</ShellButton>
        ) : null}
      </div>

      {testResult ? (
        <p
          className={`notice ${
            testResult.tone === "success" ? "notice-success" : "notice-danger"
          }`}
          role={testResult.tone === "error" ? "alert" : "status"}
        >
          {testResult.message}
        </p>
      ) : null}
    </div>
  );
}

type EmailStep = {
  link?: { href: string; label: string };
  text: string;
};

function describeEmailStatus(status: EmailStatus): {
  lines: string[];
  ready: boolean;
  steps?: EmailStep[];
  title: string;
} {
  switch (status.state) {
    case "capture":
      return {
        lines: [
          "This is a development setup. Emails are saved to a folder on this machine instead of being sent.",
        ],
        ready: true,
        title: localizedMessages.extracted.componentsSettingsOrganizationSettings.emailsAreBeingCapturedNotSent,
      };
    case "capture_refused":
      return status.onVercel
        ? {
            lines: [
              "EMAIL_DRIVER=capture drops every email and cannot be used in production, so this site refuses to send anything: no sign-up confirmations and no signing invitations.",
            ],
            ready: false,
            steps: [
              {
                text: "In this project on Vercel, open Settings, then Environment Variables, and remove EMAIL_DRIVER (or set it to resend).",
              },
              {
                link: {
                  href: RESEND_MARKETPLACE_URL,
                  label: localizedMessages.extracted.componentsSettingsOrganizationSettings.resendOnTheVercelMarketplace,
                },
                text: "Connect Resend and check that RESEND_API_KEY is listed for Production.",
              },
              {
                text: "Open Deployments, open the ••• menu on the latest Production deployment and choose Redeploy, then reload this page.",
              },
            ],
            title: localizedMessages.extracted.componentsSettingsOrganizationSettings.emailCannotBeSentWithEmail,
          }
        : {
            lines: [
              "EMAIL_DRIVER=capture drops every email and cannot be used in production, so this site refuses to send anything: no sign-up confirmations and no signing invitations.",
            ],
            ready: false,
            steps: [
              {
                text: "Remove EMAIL_DRIVER=capture from the environment variables where this site runs (or set EMAIL_DRIVER=resend).",
              },
              {
                link: {
                  href: "https://resend.com/api-keys",
                  label: localizedMessages.extracted.componentsSettingsOrganizationSettings.resendApiKeys,
                },
                text: "Configure a delivery provider by setting RESEND_API_KEY if it is not set already.",
              },
              { text: "Restart the app, then reload this page." },
            ],
            title: localizedMessages.extracted.componentsSettingsOrganizationSettings.emailCannotBeSentWithEmail,
          };
    case "missing_key":
      return status.onVercel
        ? {
            lines: [
              "This site has no Resend API key, so it cannot send anything: no sign-up confirmations and no signing invitations.",
            ],
            ready: false,
            steps: [
              {
                link: {
                  href: RESEND_MARKETPLACE_URL,
                  label: localizedMessages.extracted.componentsSettingsOrganizationSettings.resendOnTheVercelMarketplace,
                },
                text: "Open Resend on the Vercel Marketplace. Choose Install (or Connect Project if your team already has Resend) and connect it to this project.",
              },
              {
                text: "In this project on Vercel, open Settings, then Environment Variables, and check that RESEND_API_KEY is listed for Production.",
              },
              {
                text: "Open Deployments, open the ••• menu on the latest Production deployment and choose Redeploy. Environment variables only reach deployments made after they were added, so a site deployed before Resend was connected still has no key until it is redeployed.",
              },
              {
                text: "When the new deployment is ready, reload this page.",
              },
            ],
            title: localizedMessages.extracted.componentsSettingsOrganizationSettings.emailIsNotConnected,
          }
        : {
            lines: [
              "This site has no Resend API key, so it cannot send anything: no sign-up confirmations and no signing invitations.",
            ],
            ready: false,
            steps: [
              {
                link: {
                  href: "https://resend.com/api-keys",
                  label: localizedMessages.extracted.componentsSettingsOrganizationSettings.resendApiKeys,
                },
                text: "Create an API key in Resend with full access, so this page can add your domain and check its DNS records.",
              },
              {
                text: "Set it as the RESEND_API_KEY environment variable where this site runs.",
              },
              { text: "Restart the app, then reload this page." },
            ],
            title: localizedMessages.extracted.componentsSettingsOrganizationSettings.emailIsNotConnected,
          };
    case "test_sender":
      return {
        lines: [
          `Emails are going out from Resend's shared test address (${status.senderAddress}). Resend only delivers those to the owner of the Resend account, so signers and new users will not receive anything yet.`,
          'Enter an address at your own domain in "Send email from" above and save. The DNS records to add will appear here.',
        ],
        ready: false,
        title: localizedMessages.extracted.componentsSettingsOrganizationSettings.emailOnlyReachesYouSoFar,
      };
    case "domain_missing":
      return {
        lines: [
          `${status.domain} has not been added to your Resend account yet. Set it up here to get the DNS records that prove you own it.`,
        ],
        ready: false,
        title: `${status.domain} needs to be set up`,
      };
    case "domain_pending":
      return {
        lines: [
          `Add these records where ${status.domain}'s DNS is managed, then check them. DNS changes can take a few minutes to be seen, and sometimes longer.`,
          ...(status.mayAlreadySend
            ? [
                "Resend has verified part of this domain, so sending may already work. Send yourself a test email to find out. If it arrives, email is working.",
              ]
            : []),
        ],
        ready: false,
        title: `Waiting for ${status.domain}'s DNS records`,
      };
    case "restricted_key":
      return {
        lines: [
          `This site's Resend key is only allowed to send email, so it cannot check ${status.domain} from here. Open Resend to add the domain and see its DNS records.`,
          "When that is done, send yourself a test email. If it arrives, email is working.",
        ],
        ready: false,
        title: localizedMessages.extracted.componentsSettingsOrganizationSettings.finishTheDomainInResend,
      };
    case "smtp_incomplete":
      return {
        lines: [
          `EMAIL_DRIVER=smtp is set, but ${status.missing.join(", ")} ${status.missing.length === 1 ? "is" : "are"} not, so nothing can be sent: no sign-up confirmations and no signing invitations.`,
        ],
        ready: false,
        steps: [
          {
            text: `Set ${status.missing.join(", ")} where this site runs, along with SMTP_USERNAME and SMTP_PASSWORD if your server wants a login, and EMAIL_FROM for the sender it accepts.`,
          },
          { text: "Restart the app, then reload this page." },
        ],
        title: localizedMessages.extracted.componentsSettingsOrganizationSettings.smtpIsNotSetUpYet,
      };
    case "smtp":
      return {
        lines: [
          localizedMessages.extracted.componentsSettingsOrganizationSettings.smtpDeliveryDescription.replace(
            /\{(senderAddress|host)\}/g,
            (_, key) => key === "senderAddress" ? status.senderAddress : status.host,
          ),
          status.verified
            ? localizedMessages.extracted.componentsSettingsOrganizationSettings.smtpTestSucceeded
            : localizedMessages.extracted.componentsSettingsOrganizationSettings.smtpTestPending,
        ],
        ready: status.verified,
        title: status.verified
          ? localizedMessages.extracted.componentsSettingsOrganizationSettings.emailIsWorking
          : localizedMessages.extracted.componentsSettingsOrganizationSettings.smtpCheckDelivery,
      };
    case "ready":
      return {
        lines: [
          `Emails are sent from ${status.senderAddress}, and ${status.domain} is verified.`,
        ],
        ready: true,
        title: localizedMessages.extracted.componentsSettingsOrganizationSettings.emailIsWorking,
      };
    case "error":
      return {
        lines: [
          `Resend could not be asked about this site's email: ${status.message}`,
        ],
        ready: false,
        title: localizedMessages.extracted.componentsSettingsOrganizationSettings.emailCouldNotBeChecked,
      };
  }
}

function DnsRecordsTable({
  domain,
  records,
}: {
  domain: string;
  records: readonly EmailDnsRecord[];
}) {
  if (records.length === 0) {
    return (
      <p className="text-sm leading-6 text-(--secondary)">{localizedMessages.extracted.componentsSettingsOrganizationSettings.resendDidNotListAnyRecords}{domain}{localizedMessages.extracted.componentsSettingsOrganizationSettings.openResendToSeeThem}</p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-(--border)">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <caption className="sr-only">{localizedMessages.extracted.componentsSettingsOrganizationSettings.dnsRecordsToAddFor}{domain}</caption>
        <thead>
          <tr className="border-b border-(--border) bg-(--surface) text-xs text-(--tertiary)">
            <th className="px-4 py-3 font-semibold" scope="col">{localizedMessages.extracted.componentsSettingsOrganizationSettings.type}</th>
            <th className="px-4 py-3 font-semibold" scope="col">{localizedMessages.extracted.componentsSettingsOrganizationSettings.name}</th>
            <th className="px-4 py-3 font-semibold" scope="col">{localizedMessages.extracted.componentsSettingsOrganizationSettings.value}</th>
            <th className="px-4 py-3 font-semibold" scope="col">{localizedMessages.extracted.componentsSettingsOrganizationSettings.status}</th>
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <tr
              className="border-b border-(--border) align-top last:border-b-0"
              key={`${record.type}-${record.name}-${record.value}`}
            >
              <td className="px-4 py-3 font-semibold text-(--fg)">
                {record.type}
                {record.priority !== null ? (
                  <span className="block text-xs font-normal text-(--tertiary)">{localizedMessages.extracted.componentsSettingsOrganizationSettings.priority}{record.priority}
                  </span>
                ) : null}
              </td>
              <td className="px-4 py-3 font-mono text-[0.8rem] break-all text-(--fg)">
                {record.name}
              </td>
              <td className="px-4 py-3 font-mono text-[0.8rem] break-all text-(--fg)">
                {record.value}
              </td>
              <td className="px-4 py-3 text-(--secondary)">
                {record.status === "verified" ? residualMessages.residualUi.src_components_settings_organization_settings.m466f756e64 : residualMessages.residualUi.src_components_settings_organization_settings.m4e6f7420666f756e6420796574}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
