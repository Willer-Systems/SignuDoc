"use client";
import { messages as residualMessages } from "@/lib/i18n";


import { messages as localizedMessages } from "../../lib/i18n/index.ts";


import { useId, useState, type FormEvent } from "react";

import { ShellButton } from "@/components/shared/form-shell";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MAX_TEMPLATE_ROLE_NAME_LENGTH } from "@/lib/schemas/template";

type SaveTemplateDialogProps = {
  /** Whether the sender is on a team, so they can share the template. */
  canShare?: boolean;
  envelopeId: string;
  /** What the template is called unless the sender changes it. */
  initialName: string;
  onCancel: () => void;
  onSaved: (templateName: string) => void;
  /** In signing order. The names only say whose place is being named. */
  signers: readonly {
    id: string;
    name: string;
    role?: "approver" | "signer";
  }[];
};

const genericError = "Something went wrong. Please try again.";

/**
 * Asks what to call the template and each place in its signing order, then
 * saves the envelope as a template.
 */
export function SaveTemplateDialog({
  canShare = false,
  envelopeId,
  initialName,
  onCancel,
  onSaved,
  signers,
}: SaveTemplateDialogProps) {
  const formId = useId();
  const [name, setName] = useState(initialName);
  const [roleNames, setRoleNames] = useState(() =>
    signers.map((_, index) => `Signer ${String(index + 1)}`),
  );
  const [sharedWithTeams, setSharedWithTeams] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const trimmedRoleNames = roleNames.map((roleName) => roleName.trim());
  const hasRepeatedRoleName =
    new Set(trimmedRoleNames.map((roleName) => roleName.toLowerCase())).size !==
    trimmedRoleNames.length;
  const canSave =
    name.trim().length > 0 &&
    trimmedRoleNames.every((roleName) => roleName.length > 0) &&
    !hasRepeatedRoleName;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSave || isSaving) {
      return;
    }

    setErrorMessage(null);
    setIsSaving(true);

    try {
      const response = await fetch(`/api/envelopes/${envelopeId}/template`, {
        body: JSON.stringify({
          name,
          roleNames: trimmedRoleNames,
          sharedWithTeams,
        }),
        headers: { "content-type": "application/json" },
        method: "POST",
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        name?: string;
      } | null;

      if (!response.ok) {
        setErrorMessage(payload?.error ?? genericError);
        return;
      }

      onSaved(payload?.name ?? name.trim());
    } catch {
      setErrorMessage(genericError);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !isSaving) {
          onCancel();
        }
      }}
    >
      <DialogContent className="max-w-lg sm:p-8" showCloseButton={false}>
        <form className="space-y-5" onSubmit={handleSubmit}>
          <DialogHeader className="space-y-3">
            <DialogTitle>{localizedMessages.extracted.componentsTemplatesSaveTemplateDialog.saveAsATemplate}</DialogTitle>
            <DialogDescription asChild>
              <div className="space-y-2 text-sm leading-6 text-(--secondary)">
                <p>{localizedMessages.extracted.componentsTemplatesSaveTemplateDialog.aTemplateKeepsThisDocumentWhere}</p>
              </div>
            </DialogDescription>
          </DialogHeader>

          <label className="grid gap-1.5" htmlFor={`${formId}-name`}>
            <span className="text-[0.8125rem] font-semibold text-(--secondary)">{localizedMessages.extracted.componentsTemplatesSaveTemplateDialog.templateName}</span>
            <input
              autoFocus
              className="field-input"
              disabled={isSaving}
              id={`${formId}-name`}
              maxLength={160}
              onChange={(event) => {
                setErrorMessage(null);
                setName(event.target.value);
              }}
              type="text"
              value={name}
            />
          </label>

          <fieldset className="grid gap-3">
            <legend className="text-[0.9375rem] font-extrabold text-(--fg)">{localizedMessages.extracted.componentsTemplatesSaveTemplateDialog.whoSigns}</legend>
            <p className="text-[0.8125rem] leading-5 text-(--secondary)">{localizedMessages.extracted.componentsTemplatesSaveTemplateDialog.nameEachPlaceInTheSigning}</p>
            {signers.map((signer, index) => (
              <label
                className="well grid gap-1.5 px-4 py-3"
                htmlFor={`${formId}-role-${String(index)}`}
                key={signer.id}
              >
                <span className="text-[0.8125rem] font-semibold text-(--secondary)">{localizedMessages.extracted.componentsTemplatesSaveTemplateDialog.signer}{index + 1}{localizedMessages.extracted.componentsTemplatesSaveTemplateDialog.here}{signer.name}
                </span>
                <input
                  className="field-input"
                  disabled={isSaving}
                  id={`${formId}-role-${String(index)}`}
                  maxLength={MAX_TEMPLATE_ROLE_NAME_LENGTH}
                  onChange={(event) => {
                    setErrorMessage(null);
                    setRoleNames((current) =>
                      current.map((roleName, roleIndex) =>
                        roleIndex === index ? event.target.value : roleName,
                      ),
                    );
                  }}
                  type="text"
                  value={roleNames[index] ?? ""}
                />
                {signer.role === "approver" ? (
                  <span className="text-xs text-(--tertiary)">{localizedMessages.extracted.componentsTemplatesSaveTemplateDialog.approvesOrRejectsWithNoFields}</span>
                ) : null}
              </label>
            ))}
            {hasRepeatedRoleName ? (
              <p className="text-xs font-semibold text-(--danger)" role="alert">{localizedMessages.extracted.componentsTemplatesSaveTemplateDialog.giveEachSignerADifferentName}</p>
            ) : null}
          </fieldset>

          {canShare ? (
            <label className="flex items-start gap-2 text-sm leading-6 text-(--fg)">
              <input
                checked={sharedWithTeams}
                className="mt-1"
                disabled={isSaving}
                name="template-shared-with-teams"
                onChange={(event) => setSharedWithTeams(event.target.checked)}
                type="checkbox"
              />
              <span>{localizedMessages.extracted.componentsTemplatesSaveTemplateDialog.shareWithMyTeams}<span className="block text-xs text-(--tertiary)">{localizedMessages.extracted.componentsTemplatesSaveTemplateDialog.peopleOnYourTeamsCanUse}</span>
              </span>
            </label>
          ) : null}

          {errorMessage ? (
            <div className="notice notice-danger" role="alert">
              <p>{errorMessage}</p>
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
            <ShellButton
              disabled={isSaving}
              onClick={onCancel}
              variant="secondary"
            >{localizedMessages.extracted.componentsTemplatesSaveTemplateDialog.cancel}</ShellButton>
            <ShellButton disabled={!canSave} loading={isSaving} type="submit">
              {isSaving ? residualMessages.residualUi.src_components_templates_save_template_dialog.m536176696e672e2e2e : residualMessages.residualUi.src_components_templates_save_template_dialog.m536176652074656d706c617465}
            </ShellButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
