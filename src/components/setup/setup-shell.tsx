"use client";
import { messages as coverageMessages } from "../../lib/i18n/index.ts";


import { messages as localizedMessages } from "../../lib/i18n/index.ts";


import { useRouter } from "next/navigation";
import {
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";

import { Brand } from "@/components/layout/brand";
import { PublicLegalFooter } from "@/components/layout/public-legal-links";
import { FieldShell, ShellButton } from "@/components/shared/form-shell";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth/client";
import { cn } from "@/lib/cn";
import {
  buildSenderAddress,
  DEFAULT_SENDER_LOCAL_PART,
  DEFAULT_SENDING_SUBDOMAIN,
  joinSendingDomain,
  normalizeSubdomain,
  readResendEmailDomain,
  suggestSendingRootDomain,
  type SenderAddressParts,
} from "@/lib/sending-domain";
import type { SetupFieldName, SetupView } from "@/lib/setup";
import { getEmailDomain, suggestSignupPolicy } from "@/lib/signup-policy";

export type SetupShellView =
  | Exclude<SetupView, { view: "complete" }>
  | { view: "complete" }
  | { view: "no_database" };

type SetupShellProps = {
  hosted: boolean;
  onVercel: boolean;
  /**
   * A support address setup does not ask for, because SUPPORT_EMAIL sets it
   * or one is saved already. Its domain helps guess the sending domain.
   */
  knownSupportAddress: string | null;
  /** RESEND_EMAIL_DOMAIN, set by the Resend integration on Vercel. */
  resendDomain: string | null;
  /** The host this site answers on, used to guess the sending domain. */
  siteHost: string | null;
  view: SetupShellView;
};

type SetupValues = Record<SetupFieldName, string>;
type SetupErrors = Partial<Record<SetupFieldName, string>>;

type SetupResponse = {
  error?: string;
  fieldErrors?: SetupErrors;
  redirectTo?: string;
} | null;

const GENERIC_ERROR_MESSAGE = "Setup could not be completed. Please try again.";

const emptyValues: SetupValues = {
  email: "",
  fullName: "",
  organizationName: "",
  password: "",
  senderAddress: "",
  setupToken: "",
  supportAddress: "",
};

export function SetupShell({
  hosted,
  knownSupportAddress,
  onVercel,
  resendDomain,
  siteHost,
  view,
}: SetupShellProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <header>
        <div className="page-width flex items-center justify-between gap-4 py-4">
          <Brand href="/setup" />
          <span className="pill pill-accent">{localizedMessages.extracted.componentsSetupSetupShell.setup}</span>
        </div>
      </header>

      <main className="page-width flex flex-1 items-start justify-center py-8 sm:py-14">
        <div className="flex w-full justify-center" data-animate="enter">
          <section className="panel w-full max-w-[520px] p-8 sm:p-10">
            <SetupContent
              hosted={hosted}
              knownSupportAddress={knownSupportAddress}
              onVercel={onVercel}
              resendDomain={resendDomain}
              siteHost={siteHost}
              view={view}
            />
          </section>
        </div>
      </main>

      <PublicLegalFooter />
    </div>
  );
}

function SetupContent({
  hosted,
  knownSupportAddress,
  onVercel,
  resendDomain,
  siteHost,
  view,
}: SetupShellProps) {
  if (view.view === "no_database") {
    return (
      <SetupNotice title={localizedMessages.extracted.componentsSetupSetupShell.connectADatabase}>
        <p>{localizedMessages.extracted.componentsSetupSetupShell.thisSiteDoesNotHaveA}</p>
        {onVercel ? (
          <p>{localizedMessages.extracted.componentsSetupSetupShell.inVercelOpenThisProjectS}</p>
        ) : (
          <p>{localizedMessages.extracted.componentsSetupSetupShell.setTheDatabaseUrlEnvironmentVariable}<code>{"npm run db:migrate"}</code>{localizedMessages.extracted.componentsSetupSetupShell.restartTheAppAndReloadThis}</p>
        )}
      </SetupNotice>
    );
  }

  if (view.view === "unmigrated") {
    return (
      <SetupNotice title={localizedMessages.extracted.componentsSetupSetupShell.theDatabaseIsNotReady}>
        <p>{localizedMessages.extracted.componentsSetupSetupShell.theDatabaseIsConnectedButIts}</p>
        {onVercel ? (
          <p>{localizedMessages.extracted.componentsSetupSetupShell.deployThisProjectAgainTablesAre}</p>
        ) : (
          <p>{localizedMessages.extracted.componentsSetupSetupShell.run}<code>{"npm run db:migrate"}</code>{localizedMessages.extracted.componentsSetupSetupShell.restartTheAppAndReloadThis}</p>
        )}
      </SetupNotice>
    );
  }

  if (view.view === "claim") {
    if (!view.tokenConfigured) {
      return (
        <SetupNotice title={localizedMessages.extracted.componentsSetupSetupShell.chooseAnAdministrator}>
          <p>{localizedMessages.extracted.componentsSetupSetupShell.thisSiteAlreadyHasAccountsBut}</p>
          <p>{localizedMessages.extracted.componentsSetupSetupShell.theTokenIsAskedForHere}</p>
        </SetupNotice>
      );
    }

    if (!view.signedInEmail) {
      return (
        <SetupNotice title={localizedMessages.extracted.componentsSetupSetupShell.chooseAnAdministrator}>
          <p>{localizedMessages.extracted.componentsSetupSetupShell.thisSiteAlreadyHasAccountsBut1}</p>
          <ShellButton className="w-full" href="/login" variant="primary">{localizedMessages.extracted.componentsSetupSetupShell.goToLogIn}</ShellButton>
        </SetupNotice>
      );
    }
  }

  if (view.view === "complete") {
    return null;
  }

  return (
    <SetupForm
      hosted={hosted}
      knownSupportAddress={knownSupportAddress}
      resendDomain={resendDomain}
      siteHost={siteHost}
      view={view}
    />
  );
}

function SetupNotice({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <h1 className="text-[clamp(1.875rem,4.5vw,2.375rem)] font-extrabold leading-[1.08] tracking-[-0.035em] text-(--fg)">
          {title}
        </h1>
      </div>
      <div className="space-y-4 text-sm leading-6 text-muted-foreground [&_code]:rounded-md [&_code]:bg-(--surface) [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.8125rem] [&_code]:text-(--fg)">
        {children}
      </div>
    </div>
  );
}

function describeSignupStart(email: string, hosted: boolean): string | null {
  if (hosted) {
    return null;
  }

  if (!getEmailDomain(email)) {
    return null;
  }

  const policy = suggestSignupPolicy(email);

  if (policy.signupMode === "domains") {
    return `Other people with an @${policy.allowedEmailDomains[0]} address will be able to create accounts. You can change this in Settings.`;
  }

  return "Only you will have an account to begin with. You can let other people in from Settings.";
}

type SenderErrors = Partial<Record<keyof SenderAddressParts, string>>;

function SetupForm({
  hosted,
  knownSupportAddress,
  resendDomain,
  siteHost,
  view,
}: {
  hosted: boolean;
  knownSupportAddress: string | null;
  resendDomain: string | null;
  siteHost: string | null;
  view: Extract<SetupShellView, { view: "claim" | "create" }>;
}) {
  const [values, setValues] = useState<SetupValues>(emptyValues);
  // The domain the Resend integration set up comes first. Without one,
  // until the administrator types a domain of their own, it follows what
  // setup can tell from the site's address and the emails typed above.
  const [integrationSender] = useState(() =>
    readResendEmailDomain(resendDomain),
  );
  const [sender, setSender] = useState<SenderAddressParts>(
    () =>
      integrationSender ?? {
        localPart: DEFAULT_SENDER_LOCAL_PART,
        rootDomain: "",
        subdomain: DEFAULT_SENDING_SUBDOMAIN,
      },
  );
  const [rootDomainEdited, setRootDomainEdited] = useState(
    integrationSender !== null,
  );
  const [senderErrors, setSenderErrors] = useState<SenderErrors>({});
  const [errors, setErrors] = useState<SetupErrors>({});
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSwitchingAccount, setIsSwitchingAccount] = useState(false);
  const router = useRouter();
  const isCreate = view.view === "create";
  const requiresToken = isCreate ? view.requiresToken : true;
  const asksForSender = isCreate && !view.senderAddressFromEnv;
  const asksForSupport = view.asksForSupportAddress;
  const suggestedRootDomain = asksForSender
    ? suggestSendingRootDomain({
        emails: [values.email, values.supportAddress, knownSupportAddress],
        siteHost,
      })
    : null;
  const senderParts: SenderAddressParts = {
    ...sender,
    rootDomain: rootDomainEdited
      ? sender.rootDomain
      : (suggestedRootDomain ?? ""),
  };

  function handleSenderChange(field: keyof SenderAddressParts) {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const nextValue = event.target.value;

      if (field === "rootDomain") {
        setRootDomainEdited(true);
      }

      setSender((current) => ({ ...current, [field]: nextValue }));
      setSenderErrors((current) => ({ ...current, [field]: undefined }));
      setErrors((current) => ({ ...current, senderAddress: undefined }));
      setBannerMessage(null);
    };
  }

  async function handleSwitchAccount() {
    if (isSwitchingAccount) {
      return;
    }

    setIsSwitchingAccount(true);

    // The login page sends anyone who is signed in on to the dashboard, so
    // the current session has to end before it will show its form.
    await authClient.signOut().catch(() => undefined);
    router.push("/login");
  }

  function handleChange(field: SetupFieldName) {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const nextValue = event.target.value;

      setValues((currentValues) => ({ ...currentValues, [field]: nextValue }));
      setErrors((currentErrors) => ({ ...currentErrors, [field]: undefined }));
      setBannerMessage(null);
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    setBannerMessage(null);
    setErrors({});
    setSenderErrors({});

    const builtSender = asksForSender
      ? buildSenderAddress(senderParts)
      : { address: null, error: null };

    if (builtSender.error) {
      setSenderErrors({ [builtSender.error.field]: builtSender.error.message });
      setBannerMessage("Check the address this site sends email from.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/setup", {
        body: JSON.stringify({
          organizationName: values.organizationName,
          setupToken: requiresToken ? values.setupToken : undefined,
          supportAddress: asksForSupport ? values.supportAddress : undefined,
          ...(isCreate
            ? {
                email: values.email,
                fullName: values.fullName,
                password: values.password,
                senderAddress: builtSender.address ?? undefined,
              }
            : {}),
        }),
        headers: { "content-type": "application/json" },
        method: "POST",
      });
      const payload = (await response
        .json()
        .catch(() => null)) as SetupResponse;

      if (!response.ok) {
        setErrors(payload?.fieldErrors ?? {});
        setBannerMessage(payload?.error ?? GENERIC_ERROR_MESSAGE);
        setIsSubmitting(false);
        return;
      }

      // A full page load, so the app starts again with the new session and
      // the organization's name.
      window.location.assign(payload?.redirectTo ?? "/dashboard");
    } catch {
      setBannerMessage(GENERIC_ERROR_MESSAGE);
      setIsSubmitting(false);
    }
  }

  const signupStart = isCreate
    ? describeSignupStart(values.email, hosted)
    : null;

  return (
    <div className="space-y-7">
      <div className="space-y-2">
        <h1 className="text-[clamp(1.875rem,4.5vw,2.375rem)] font-extrabold leading-[1.08] tracking-[-0.035em] text-(--fg)">
          {isCreate ? coverageMessages.coverageUi.src_components_setup_setup_shell.m53657420757020796f75722073697465 : coverageMessages.coverageUi.src_components_setup_setup_shell.m43686f6f736520616e2061646d696e6973747261746f72}
        </h1>
        <p className="pt-1 text-sm leading-6 text-muted-foreground">
          {isCreate
            ? coverageMessages.coverageUi.src_components_setup_setup_shell.m596f75206172652074686520666972737420706572736f6e20686572652e20546865206163636f756e7420796f7520637265617465206e6f77206973207468652061646d696e6973747261746f723a2069742063616e206368616e67652074686573652073657474696e6773206c6174657220616e64206465636964652077686f20656c7365206d6179207369676e2075702e
            : `You are signed in as ${view.signedInEmail ?? ""}. This account will become the administrator, who decides who may sign up and how email is sent.`}
        </p>
      </div>

      {bannerMessage ? (
        <p className="notice notice-danger" role="alert">
          {bannerMessage}
        </p>
      ) : null}

      <form className="space-y-5" noValidate onSubmit={handleSubmit}>
        <FieldShell
          autoComplete="organization"
          disabled={isSubmitting}
          error={errors.organizationName}
          helper={coverageMessages.coverageUi.src_components_setup_setup_shell.m53686f776e20696e207468652068656164657220616e6420696e20657665727920656d61696c207468697320736974652073656e64732e}
          label={localizedMessages.extracted.componentsSetupSetupShell.organizationName}
          name="setup-organization-name"
          onChange={handleChange("organizationName")}
          placeholder={localizedMessages.extracted.componentsSetupSetupShell.acmeCorp}
          readOnly={false}
          value={values.organizationName}
        />

        {asksForSupport ? (
          <FieldShell
            autoComplete="off"
            disabled={isSubmitting}
            error={errors.supportAddress}
            helper={coverageMessages.coverageUi.src_components_setup_setup_shell.m5369676e65727320616e642070656f706c65207769746820616e206163636f756e742061726520746f6c6420746f207772697465206865726520666f722068656c702c20616e64207265706c69657320746f20746869732073697465277320656d61696c7320636f6d6520686572652e20596f752063616e206368616e676520697420696e2053657474696e67732e}
            ignorePasswordManagers
            label={localizedMessages.extracted.componentsSetupSetupShell.supportEmail}
            name="setup-support-address"
            onChange={handleChange("supportAddress")}
            placeholder="help@acmecorp.com"
            readOnly={false}
            type="email"
            value={values.supportAddress}
          />
        ) : null}

        {isCreate ? (
          <>
            <FieldShell
              autoComplete="name"
              disabled={isSubmitting}
              error={errors.fullName}
              label={localizedMessages.extracted.componentsSetupSetupShell.yourName}
              name="setup-full-name"
              onChange={handleChange("fullName")}
              placeholder="Jane Smith"
              readOnly={false}
              value={values.fullName}
            />
            <FieldShell
              // "username" tells password managers this is the login the
              // new password belongs to, so they save the two together.
              autoComplete="username"
              disabled={isSubmitting}
              error={errors.email}
              helper={signupStart ?? undefined}
              label={localizedMessages.extracted.componentsSetupSetupShell.yourEmail}
              name="setup-email"
              onChange={handleChange("email")}
              placeholder="jane@acmecorp.com"
              readOnly={false}
              type="email"
              value={values.email}
            />
            <FieldShell
              autoComplete="new-password"
              disabled={isSubmitting}
              error={errors.password}
              helper={coverageMessages.coverageUi.src_components_setup_setup_shell.m313520746f2031323820636861726163746572732e204c657420796f75722070617373776f7264206d616e61676572206d616b65206f6e652e}
              label={localizedMessages.extracted.componentsSetupSetupShell.password}
              // No maxLength: the browser would cut a longer password short
              // without a word, and the account would get a password other
              // than the one typed. Setup refuses one over 128 instead.
              minLength={15}
              name="setup-password"
              passwordRules="minlength: 20; maxlength: 64; required: lower; required: upper; required: digit; allowed: [-_.!@#$%^&*];"
              onChange={handleChange("password")}
              placeholder={localizedMessages.extracted.componentsSetupSetupShell.enterAPassword}
              readOnly={false}
              type="password"
              value={values.password}
            />
          </>
        ) : null}

        {asksForSender ? (
          <SenderFields
            disabled={isSubmitting}
            errors={senderErrors}
            onChange={handleSenderChange}
            parts={senderParts}
            serverError={errors.senderAddress}
            source={
              integrationSender &&
              sender.rootDomain === integrationSender.rootDomain
                ? "integration"
                : !rootDomainEdited && suggestedRootDomain !== null
                  ? "guess"
                  : null
            }
          />
        ) : null}

        {requiresToken ? (
          <FieldShell
            autoComplete="off"
            disabled={isSubmitting}
            error={errors.setupToken}
            helper={coverageMessages.coverageUi.src_components_setup_setup_shell.m5468652076616c7565206f66207468652053455455505f544f4b454e20656e7669726f6e6d656e74207661726961626c65206f6e2074686973206465706c6f796d656e742e}
            // Not a password of the account being made, so a password
            // manager should neither fill nor save it.
            ignorePasswordManagers
            label={localizedMessages.extracted.componentsSetupSetupShell.setupToken}
            name="setup-token"
            onChange={handleChange("setupToken")}
            readOnly={false}
            type="password"
            value={values.setupToken}
          />
        ) : null}

        <ShellButton
          className="w-full"
          disabled={isSubmitting}
          loading={isSubmitting}
          type="submit"
          variant="primary"
        >
          {isSubmitting
            ? coverageMessages.coverageUi.src_components_setup_setup_shell.m53657474696e672075702e2e2e
            : isCreate
              ? coverageMessages.coverageUi.src_components_setup_setup_shell.m46696e697368207365747570
              : coverageMessages.coverageUi.src_components_setup_setup_shell.m4265636f6d65207468652061646d696e6973747261746f72}
        </ShellButton>
      </form>

      {!isCreate ? (
        <p className="border-t border-(--border) pt-5 text-sm text-(--secondary)">{localizedMessages.extracted.componentsSetupSetupShell.notTheRightAccount}{" "}
          <button
            className="cursor-pointer font-bold text-(--accent-ink) underline-offset-4 hover:underline disabled:cursor-default disabled:opacity-60"
            disabled={isSwitchingAccount}
            onClick={handleSwitchAccount}
            type="button"
          >{localizedMessages.extracted.componentsSetupSetupShell.logInAsSomeoneElse}</button>
        </p>
      ) : null}
    </div>
  );
}

const senderLabelClass = "text-[0.8125rem] font-semibold text-(--secondary)";
const senderHelperClass = "text-xs leading-5 text-(--tertiary)";
const senderErrorClass = "text-xs font-semibold text-(--danger)";

// The address this site sends from, asked for as its parts: the
// organization's domain (filled in when setup can tell it), a subdomain in
// front of it ("sign" unless changed) and the name before the @. Together
// they read as notifications@sign.acmecorp.com.
function SenderFields({
  disabled,
  errors,
  onChange,
  parts,
  serverError,
  source,
}: {
  disabled: boolean;
  errors: SenderErrors;
  onChange: (
    field: keyof SenderAddressParts,
  ) => (event: ChangeEvent<HTMLInputElement>) => void;
  parts: SenderAddressParts;
  serverError?: string;
  /** Where the domain shown came from, if setup filled it in. */
  source: "guess" | "integration" | null;
}) {
  const built = buildSenderAddress(parts);
  const rootDomain = parts.rootDomain.trim().toLowerCase();
  // The same tidying the saved address gets, so the preview matches it.
  const subdomain = normalizeSubdomain(parts.subdomain) ?? "";
  const sendingDomain = rootDomain
    ? joinSendingDomain(rootDomain, subdomain)
    : null;
  const rootError = errors.rootDomain ?? serverError;
  const passwordManagerIgnore = {
    "data-1p-ignore": "true",
    "data-lpignore": "true",
  };

  return (
    <fieldset className="space-y-4 rounded-2xl border border-(--border) p-4 sm:p-5">
      <legend className="px-1 text-sm font-bold text-(--fg)">{localizedMessages.extracted.componentsSetupSetupShell.sendEmailFrom}</legend>
      <p className={senderHelperClass}>{localizedMessages.extracted.componentsSetupSetupShell.optionalEmailIsSentThroughResend}</p>

      <div className="space-y-2 text-sm">
        <label className={senderLabelClass} htmlFor="setup-sender-domain">{localizedMessages.extracted.componentsSetupSetupShell.yourDomain}</label>
        <Input
          aria-describedby="setup-sender-domain-description"
          aria-invalid={rootError ? true : undefined}
          autoComplete="off"
          className={rootError ? "border-(--danger)" : undefined}
          disabled={disabled}
          id="setup-sender-domain"
          inputMode="url"
          name="setup-sender-domain"
          onChange={onChange("rootDomain")}
          placeholder={localizedMessages.extracted.componentsSetupSetupShell.acmecorpCom}
          spellCheck={false}
          value={parts.rootDomain}
          {...passwordManagerIgnore}
        />
        <p
          className={rootError ? senderErrorClass : senderHelperClass}
          id="setup-sender-domain-description"
        >
          {rootError ??
            (source === "integration"
              ? coverageMessages.coverageUi.src_components_setup_setup_shell.m54686520646f6d61696e2074686520526573656e6420696e746567726174696f6e20776173207365742075702077697468206f6e2056657263656c2e
              : source === "guess"
                ? coverageMessages.coverageUi.src_components_setup_setup_shell.m46696c6c656420696e2066726f6d207468697320736974652773206164647265737320616e642074686520656d61696c732061626f76652e204368616e676520697420696620796f7572206f7267616e697a6174696f6e207573657320616e6f7468657220646f6d61696e2e
                : coverageMessages.coverageUi.src_components_setup_setup_shell.m54686520646f6d61696e20796f7572206f7267616e697a6174696f6e277320656d61696c20757365732c20737563682061732061636d65636f72702e636f6d2e)}
        </p>
      </div>

      <div className="space-y-2 text-sm">
        <label className={senderLabelClass} htmlFor="setup-sender-subdomain">{localizedMessages.extracted.componentsSetupSetupShell.subdomain}</label>
        <div className="flex items-center gap-2">
          <Input
            aria-describedby="setup-sender-subdomain-description"
            aria-invalid={errors.subdomain ? true : undefined}
            autoComplete="off"
            className={cn(
              "w-40 flex-none",
              errors.subdomain ? "border-(--danger)" : "",
            )}
            disabled={disabled}
            id="setup-sender-subdomain"
            name="setup-sender-subdomain"
            onChange={onChange("subdomain")}
            placeholder={localizedMessages.extracted.componentsSetupSetupShell.none}
            spellCheck={false}
            value={parts.subdomain}
            {...passwordManagerIgnore}
          />
          <span className="min-w-0 truncate text-sm text-(--secondary)">
            .{rootDomain || "acmecorp.com"}
          </span>
        </div>
        <p
          className={errors.subdomain ? senderErrorClass : senderHelperClass}
          id="setup-sender-subdomain-description"
        >
          {errors.subdomain ??
            (subdomain
              ? `Recommended. Mail comes from ${sendingDomain ?? `${subdomain}.acmecorp.com`}, so its DNS records and sending reputation stay apart from your everyday email. Clear it to send from ${rootDomain || "the domain"} itself.`
              : `Mail will come from ${rootDomain || "the domain"} itself. A subdomain such as ${DEFAULT_SENDING_SUBDOMAIN} keeps it apart from your everyday email.`)}
        </p>
      </div>

      <div className="space-y-2 text-sm">
        <label className={senderLabelClass} htmlFor="setup-sender-local-part">{localizedMessages.extracted.componentsSetupSetupShell.address}</label>
        <div className="flex items-center gap-2">
          <Input
            aria-describedby="setup-sender-local-part-description"
            aria-invalid={errors.localPart ? true : undefined}
            autoComplete="off"
            className={cn(
              "w-40 flex-none",
              errors.localPart ? "border-(--danger)" : "",
            )}
            disabled={disabled}
            id="setup-sender-local-part"
            name="setup-sender-local-part"
            onChange={onChange("localPart")}
            spellCheck={false}
            value={parts.localPart}
            {...passwordManagerIgnore}
          />
          <span className="min-w-0 truncate text-sm text-(--secondary)">
            @{sendingDomain ?? "acmecorp.com"}
          </span>
        </div>
        <p
          className={errors.localPart ? senderErrorClass : senderHelperClass}
          id="setup-sender-local-part-description"
        >
          {errors.localPart ??
            coverageMessages.coverageUi.src_components_setup_setup_shell.m4e6f626f6479206e6565647320746f20726561642074686973206d61696c626f783a207265706c69657320676f20746f2074686520737570706f727420656d61696c2e}
        </p>
      </div>

      {built.address ? (
        <p className="rounded-xl bg-(--surface) px-4 py-3 text-xs leading-5 text-(--secondary)">{localizedMessages.extracted.componentsSetupSetupShell.emailsWillComeFrom}{" "}
          <strong className="font-semibold text-(--fg)">{built.address}</strong>{localizedMessages.extracted.componentsSetupSetupShell.ifResendIsConnectedSetupAdds}{built.sendingDomain}{localizedMessages.extracted.componentsSetupSetupShell.toItAndTheNextScreen}</p>
      ) : null}
    </fieldset>
  );
}
