"use client";
import { messages as coverageMessages } from "../../lib/i18n/index.ts";

import { messages as residualMessages } from "@/lib/i18n";


import { messages as localizedMessages } from "../../lib/i18n/index.ts";


import { useState, type FormEvent } from "react";

import { getSignerPalette } from "@/components/envelopes/signer-palette";
import { ShellButton } from "@/components/shared/form-shell";
import { PageHeader } from "@/components/shared/page-header";
import { StatusPanel } from "@/components/shared/status-panel";
import {
  describeEmailProblem,
  describeNameProblem,
} from "@/lib/recipient-validation";
import {
  duplicateSignerEmailMessage,
  signerIdentityKey,
} from "@/lib/schemas/signer";
import type { UseTemplateData } from "@/lib/templates";

type UseTemplateShellProps = {
  /** Shown in place of the form when the template cannot be used. */
  errorMessage?: string;
  template?: UseTemplateData;
};

type Person = {
  email: string;
  name: string;
};

type PersonErrors = {
  email?: string;
  name?: string;
};

const genericError = "Something went wrong. Please try again.";

function findErrors(
  people: readonly Person[],
  roles: readonly { name: string; step?: number }[],
): PersonErrors[] {
  // The roles' steps of the signing order. A template saved before steps
  // existed has none, and its people sign one after the other.
  const steps = roles.every((role) => role.step !== undefined)
    ? roles.map((role) => role.step)
    : people.map((_, index) => index + 1);

  // Two people may share an address when their names differ.
  const personCounts = new Map<string, number>();

  for (const person of people) {
    if (person.email.trim()) {
      const key = signerIdentityKey(person);

      personCounts.set(key, (personCounts.get(key) ?? 0) + 1);
    }
  }

  return people.map((person, index) => {
    const errors: PersonErrors = {};
    const email = person.email.trim().toLowerCase();
    // People who share an address sign one after the other, so each gets
    // their own email in turn: never in the same step.
    const sameStepIndex = people.findIndex(
      (other, otherIndex) =>
        otherIndex < index &&
        steps[otherIndex] === steps[index] &&
        other.email.trim().toLowerCase() === email,
    );

    const nameProblem = describeNameProblem(person.name);
    const emailProblem = describeEmailProblem(person.email);

    if (nameProblem) {
      errors.name = nameProblem;
    }

    if (emailProblem) {
      errors.email = emailProblem;
    } else if ((personCounts.get(signerIdentityKey(person)) ?? 0) > 1) {
      errors.email = duplicateSignerEmailMessage;
    } else if (email.length > 0 && sameStepIndex >= 0) {
      errors.email = `${roles[sameStepIndex]?.name ?? "Another signer"} has this address too and signs at the same time. People who share an address sign one after the other, so use a different address here.`;
    }

    return errors;
  });
}

/** Names a person for each role of a template and starts a draft from it. */
export function UseTemplateShell({
  errorMessage,
  template,
}: UseTemplateShellProps) {
  const [title, setTitle] = useState(template?.name ?? "");
  const [people, setPeople] = useState<Person[]>(() =>
    (template?.roles ?? []).map(() => ({ email: "", name: "" })),
  );
  const [showErrors, setShowErrors] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!template) {
    return (
      <div className="space-y-5">
        <PageHeader title={localizedMessages.extracted.componentsTemplatesUseTemplateShell.useATemplate} />
        <StatusPanel
          action={{ href: "/templates", label: localizedMessages.extracted.componentsTemplatesUseTemplateShell.backToTemplates }}
          description={
            errorMessage ??
            coverageMessages.coverageUi.src_components_templates_use_template_shell.m576520636f756c646e2774206c6f616420746869732074656d706c6174652e2054727920616761696e20696e2061206d6f6d656e742e
          }
          title={localizedMessages.extracted.componentsTemplatesUseTemplateShell.thisTemplateCanTBeUsed}
          tone="error"
        />
      </div>
    );
  }

  const errors = findErrors(people, template.roles);
  const titleError =
    title.trim().length === 0 ? "Give the envelope a title" : undefined;
  const canSubmit =
    !titleError && errors.every((error) => !error.name && !error.email);

  function updatePerson(index: number, patch: Partial<Person>) {
    setSubmitError(null);
    setPeople((current) =>
      current.map((person, personIndex) =>
        personIndex === index ? { ...person, ...patch } : person,
      ),
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setShowErrors(true);

    if (!template || !canSubmit || isSubmitting) {
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/templates/${template.id}/use`, {
        body: JSON.stringify({
          roleIds: template.roles.map((role) => role.id),
          signers: people,
          title,
        }),
        headers: { "content-type": "application/json" },
        method: "POST",
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        redirectPath?: string;
      } | null;

      if (!response.ok || !payload?.redirectPath) {
        setSubmitError(payload?.error ?? genericError);
        setIsSubmitting(false);
        return;
      }

      // The button stays busy until the next page takes over.
      window.location.assign(payload.redirectPath);
    } catch {
      setSubmitError(genericError);
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        description={`${template.name} · ${template.pageCountLabel} · ${template.fieldCountLabel}`}
        title={localizedMessages.extracted.componentsTemplatesUseTemplateShell.useATemplate}
      />

      <form
        className="panel space-y-6 p-5 sm:p-8"
        data-animate="enter"
        data-animate-delay="1"
        noValidate
        onSubmit={handleSubmit}
      >
        <label className="grid max-w-xl gap-1.5">
          <span className="text-[0.8125rem] font-semibold text-(--secondary)">{localizedMessages.extracted.componentsTemplatesUseTemplateShell.envelopeTitle}</span>
          <input
            aria-invalid={showErrors && titleError ? true : undefined}
            className="field-input"
            disabled={isSubmitting}
            maxLength={160}
            onChange={(event) => {
              setSubmitError(null);
              setTitle(event.target.value);
            }}
            type="text"
            value={title}
          />
          {showErrors && titleError ? (
            <span
              className="text-xs font-semibold text-(--danger)"
              role="alert"
            >
              {titleError}
            </span>
          ) : null}
        </label>

        <div className="space-y-3">
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold text-(--fg)">{localizedMessages.extracted.componentsTemplatesUseTemplateShell.whoIsSigningThisTime}</h2>
            <p className="text-sm leading-6 text-(--secondary)">{localizedMessages.extracted.componentsTemplatesUseTemplateShell.theyReceiveTheDocumentInThis}</p>
          </div>

          <ol className="space-y-3">
            {template.roles.map((role, index) => {
              const palette = getSignerPalette(index);
              const person = people[index] ?? { email: "", name: "" };
              const nameError = showErrors ? errors[index]?.name : undefined;
              const emailError = showErrors ? errors[index]?.email : undefined;

              return (
                <li className="well p-4 sm:p-5" key={role.id}>
                  <span
                    className="pill"
                    style={{
                      backgroundColor: palette.tint,
                      color: palette.color,
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="size-2 rounded-full"
                      style={{ backgroundColor: palette.color }}
                    />
                    {role.step ?? index + 1}. {role.name}
                  </span>
                  {index > 0 &&
                  role.step !== undefined &&
                  template.roles[index - 1]?.step === role.step ? (
                    <p className="mt-2 text-[0.8125rem] leading-5 text-(--secondary)">{localizedMessages.extracted.componentsTemplatesUseTemplateShell.signsAtTheSameTimeAs}{" "}
                      {template.roles[index - 1]?.name}.
                    </p>
                  ) : null}
                  {role.kind === "approver" ? (
                    <p className="mt-2 text-[0.8125rem] leading-5 text-(--secondary)">{localizedMessages.extracted.componentsTemplatesUseTemplateShell.approvesOrRejectsTheDocumentWith}</p>
                  ) : null}

                  <div className="mt-3 grid gap-x-4 gap-y-3 md:grid-cols-2">
                    <label className="grid auto-rows-min gap-1.5">
                      <span className="text-[0.8125rem] font-semibold text-(--secondary)">{localizedMessages.extracted.componentsTemplatesUseTemplateShell.name}</span>
                      <input
                        aria-invalid={nameError ? true : undefined}
                        aria-label={`${role.name} name`}
                        className="field-input"
                        disabled={isSubmitting}
                        maxLength={120}
                        onChange={(event) =>
                          updatePerson(index, { name: event.target.value })
                        }
                        placeholder={residualMessages.residualUi.src_components_templates_use_template_shell.m4a616e6520536d697468}
                        type="text"
                        value={person.name}
                      />
                      {nameError ? (
                        <span
                          className="text-xs font-semibold text-(--danger)"
                          role="alert"
                        >
                          {nameError}
                        </span>
                      ) : null}
                    </label>

                    <label className="grid auto-rows-min gap-1.5">
                      <span className="text-[0.8125rem] font-semibold text-(--secondary)">{localizedMessages.extracted.componentsTemplatesUseTemplateShell.email}</span>
                      <input
                        aria-invalid={emailError ? true : undefined}
                        aria-label={`${role.name} email`}
                        className="field-input"
                        disabled={isSubmitting}
                        maxLength={320}
                        onChange={(event) =>
                          updatePerson(index, { email: event.target.value })
                        }
                        placeholder="jane@company.com"
                        type="email"
                        value={person.email}
                      />
                      {emailError ? (
                        <span
                          className="text-xs font-semibold text-(--danger)"
                          role="alert"
                        >
                          {emailError}
                        </span>
                      ) : null}
                    </label>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        <p className="text-sm leading-6 text-(--secondary)">{localizedMessages.extracted.componentsTemplatesUseTemplateShell.nothingIsSentYetYouWill}</p>

        {submitError ? (
          <div className="notice notice-danger" role="alert">
            <p>{submitError}</p>
          </div>
        ) : null}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <ShellButton
            disabled={isSubmitting}
            href="/templates"
            variant="secondary"
          >{localizedMessages.extracted.componentsTemplatesUseTemplateShell.cancel}</ShellButton>
          <ShellButton loading={isSubmitting} type="submit">
            {isSubmitting ? residualMessages.residualUi.src_components_templates_use_template_shell.m4372656174696e672e2e2e : residualMessages.residualUi.src_components_templates_use_template_shell.m437265617465206472616674}
          </ShellButton>
        </div>
      </form>
    </div>
  );
}
