"use client";
import { messages as residualMessages } from "@/lib/i18n";


import { messages as localizedMessages } from "../../lib/i18n/index.ts";


import { useRouter } from "next/navigation";
import { useState } from "react";

import { DocumentThumbnail } from "@/components/shared/document-thumbnail";
import { ShellButton } from "@/components/shared/form-shell";
import { PageHeader } from "@/components/shared/page-header";
import { StatusPanel } from "@/components/shared/status-panel";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { TemplateListItem } from "@/lib/templates";

type TemplatesShellProps = {
  /** Whether the viewer is on a team, so sharing reaches someone. */
  canShare?: boolean;
  initialState?: "error";
  /** Administrators may delete a template someone else shared. */
  isAdmin?: boolean;
  templates?: readonly TemplateListItem[];
};

function describeOwner(owner: NonNullable<TemplateListItem["owner"]>): string {
  const name = owner.name?.trim();

  return name ? `${name} (${owner.email})` : owner.email;
}

const pageDescription =
  "Documents you send often, with their fields and signing order already in place.";

export function TemplatesShell({
  canShare = false,
  initialState,
  isAdmin = false,
  templates = [],
}: TemplatesShellProps) {
  const router = useRouter();
  const [sharingId, setSharingId] = useState<string | null>(null);
  const [shareError, setShareError] = useState<{
    id: string;
    message: string;
  } | null>(null);
  const ownTemplates = templates.filter((template) => !template.owner);
  const teamTemplates = templates.filter((template) => template.owner);

  async function handleToggleSharing(template: TemplateListItem) {
    if (sharingId) {
      return;
    }

    setShareError(null);
    setSharingId(template.id);

    try {
      const response = await fetch(`/api/templates/${template.id}`, {
        body: JSON.stringify({ sharedWithTeams: !template.sharedWithTeams }),
        headers: { "content-type": "application/json" },
        method: "PATCH",
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;

        setShareError({
          id: template.id,
          message:
            payload?.error ?? "Unable to change this template's sharing.",
        });
        return;
      }

      router.refresh();
    } catch {
      setShareError({
        id: template.id,
        message: "Unable to change this template's sharing.",
      });
    } finally {
      setSharingId(null);
    }
  }

  function renderTemplate(template: TemplateListItem) {
    const isOwn = !template.owner;

    return (
      <li
        className="well flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
        key={template.id}
      >
        <div className="min-w-0 space-y-2">
          <h3 className="truncate text-[1.0625rem] font-extrabold text-(--fg)">
            {template.name}
          </h3>
          <p className="text-sm leading-6 text-(--secondary)">
            {template.pageCountLabel} · {template.fieldCountLabel}{localizedMessages.extracted.componentsTemplatesTemplatesShell.saved}{" "}
            {template.createdAtLabel}
            {template.owner ? ` by ${describeOwner(template.owner)}` : null}
          </p>
          {isOwn && template.sharedWithTeams ? (
            <p>
              <span className="pill pill-accent">{localizedMessages.extracted.componentsTemplatesTemplatesShell.sharedWithYourTeams}</span>
            </p>
          ) : null}
          <ul
            aria-label={`Signers in ${template.name}`}
            className="flex flex-wrap gap-2"
          >
            {template.roleNames.map((roleName, index) => (
              <li
                className="pill pill-neutral"
                key={`${String(index)}-${roleName}`}
              >
                {index + 1}. {roleName}
              </li>
            ))}
          </ul>
          {template.notReady ? (
            <p className="flex flex-wrap items-center gap-2 text-sm leading-6 text-(--secondary)">
              <span className="pill pill-warning">{localizedMessages.extracted.componentsTemplatesTemplatesShell.notReady}</span>
              {template.notReady}
            </p>
          ) : null}
          {shareError?.id === template.id ? (
            <p className="text-sm text-(--danger)" role="alert">
              {shareError.message}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {isOwn || isAdmin ? (
            <button
              aria-label={`Delete the template ${template.name}`}
              className="btn-quiet btn-quiet-danger min-h-11 px-4"
              onClick={() => {
                setDeleteError(null);
                setPendingDelete(template);
              }}
              type="button"
            >{localizedMessages.extracted.componentsTemplatesTemplatesShell.delete}</button>
          ) : null}
          {isOwn && (canShare || template.sharedWithTeams) ? (
            <button
              aria-label={
                template.sharedWithTeams
                  ? `Stop sharing the template ${template.name}`
                  : `Share the template ${template.name} with your teams`
              }
              className="btn-quiet min-h-11 px-4"
              disabled={sharingId !== null}
              onClick={() => void handleToggleSharing(template)}
              type="button"
            >
              {sharingId === template.id
                ? residualMessages.residualUi.src_components_templates_templates_shell.m536176696e672e2e2e
                : template.sharedWithTeams
                  ? residualMessages.residualUi.src_components_templates_templates_shell.m53746f702073686172696e67
                  : residualMessages.residualUi.src_components_templates_templates_shell.m53686172652077697468206d79207465616d73}
            </button>
          ) : null}
          {template.setUpHref ? (
            // Not ready to send, so the way on is to finish it.
            <ShellButton className="min-h-11" href={template.setUpHref}>{localizedMessages.extracted.componentsTemplatesTemplatesShell.finishSettingUp}</ShellButton>
          ) : template.notReady ? null : (
            <>
              <ShellButton
                className="min-h-11"
                href={`/templates/${template.id}/send-many`}
                variant="secondary"
              >{localizedMessages.extracted.componentsTemplatesTemplatesShell.sendToMany}</ShellButton>
              <ShellButton
                className="min-h-11"
                href={`/templates/${template.id}/use`}
              >{localizedMessages.extracted.componentsTemplatesTemplatesShell.useTemplate}</ShellButton>
            </>
          )}
        </div>
      </li>
    );
  }
  const [pendingDelete, setPendingDelete] = useState<TemplateListItem | null>(
    null,
  );
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  async function handleConfirmDelete() {
    if (!pendingDelete || isDeleting) {
      return;
    }

    setDeleteError(null);
    setIsDeleting(true);

    try {
      const response = await fetch(`/api/templates/${pendingDelete.id}`, {
        method: "DELETE",
      });

      // Already gone is as good as deleted.
      if (!response.ok && response.status !== 404) {
        const payload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;

        setDeleteError(payload?.error ?? "Unable to delete this template.");
        return;
      }

      setPendingDelete(null);
      router.refresh();
    } catch {
      setDeleteError("Unable to delete this template.");
    } finally {
      setIsDeleting(false);
    }
  }

  if (initialState === "error") {
    return (
      <div className="space-y-5">
        <PageHeader description={pageDescription} title={localizedMessages.extracted.componentsTemplatesTemplatesShell.templates} />
        <StatusPanel
          action={{ href: "/templates", label: "Retry" }}
          description={localizedMessages.extracted.componentsTemplatesTemplatesShell.weCouldnTLoadYourTemplates}
          title={localizedMessages.extracted.componentsTemplatesTemplatesShell.couldnTLoadTemplates}
          tone="error"
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        action={
          <ShellButton className="min-h-11" href="/templates/new">{localizedMessages.extracted.componentsTemplatesTemplatesShell.newTemplate}</ShellButton>
        }
        description={pageDescription}
        title={localizedMessages.extracted.componentsTemplatesTemplatesShell.templates}
      />

      {templates.length === 0 ? (
        <section
          className="panel px-6 py-14 sm:py-16"
          data-animate="enter"
          data-animate-delay="1"
        >
          <div className="mx-auto flex max-w-lg flex-col items-center gap-5 text-center">
            <span className="flex h-28 items-center justify-center">
              <DocumentThumbnail title="" />
            </span>
            <div className="space-y-2">
              <h2 className="text-2xl font-extrabold tracking-[-0.03em] text-(--fg)">{localizedMessages.extracted.componentsTemplatesTemplatesShell.noTemplatesYet}</h2>
              <p className="text-[0.9375rem] leading-6 text-(--secondary)">{localizedMessages.extracted.componentsTemplatesTemplatesShell.uploadAPdfAndPlaceIts}</p>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <ShellButton href="/templates/new">{localizedMessages.extracted.componentsTemplatesTemplatesShell.newTemplate}</ShellButton>
              <ShellButton href="/dashboard" variant="secondary">{localizedMessages.extracted.componentsTemplatesTemplatesShell.goToDocuments}</ShellButton>
            </div>
          </div>
        </section>
      ) : (
        <section
          className="panel p-5 sm:p-7"
          data-animate="enter"
          data-animate-delay="1"
        >
          {teamTemplates.length > 0 ? (
            <div className="space-y-6">
              <div className="space-y-3">
                <h2 className="text-lg font-extrabold text-(--fg)">{localizedMessages.extracted.componentsTemplatesTemplatesShell.myTemplates}</h2>
                {ownTemplates.length > 0 ? (
                  <ul className="space-y-3">
                    {ownTemplates.map(renderTemplate)}
                  </ul>
                ) : (
                  <p className="text-sm leading-6 text-(--secondary)">{localizedMessages.extracted.componentsTemplatesTemplatesShell.youHaveNotSavedAnyTemplates}</p>
                )}
              </div>
              <div className="space-y-3">
                <h2 className="text-lg font-extrabold text-(--fg)">{localizedMessages.extracted.componentsTemplatesTemplatesShell.fromMyTeams}</h2>
                <ul className="space-y-3">
                  {teamTemplates.map(renderTemplate)}
                </ul>
              </div>
            </div>
          ) : (
            <ul className="space-y-3">{ownTemplates.map(renderTemplate)}</ul>
          )}
        </section>
      )}

      {pendingDelete ? (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open && !isDeleting) {
              setPendingDelete(null);
            }
          }}
        >
          <DialogContent className="max-w-md sm:p-8" showCloseButton={false}>
            <div className="space-y-4">
              <DialogHeader className="space-y-3">
                <DialogTitle>{localizedMessages.extracted.componentsTemplatesTemplatesShell.deleteThisTemplate}</DialogTitle>
                <DialogDescription asChild>
                  <div className="space-y-2 text-sm leading-6 text-(--secondary)">
                    <p>
                      &ldquo;{pendingDelete.name}{localizedMessages.extracted.componentsTemplatesTemplatesShell.willBeRemovedForGood}</p>
                    <p>{localizedMessages.extracted.componentsTemplatesTemplatesShell.documentsYouAlreadyMadeFromIt}</p>
                    {pendingDelete.owner ? (
                      <p>
                        {describeOwner(pendingDelete.owner)}{localizedMessages.extracted.componentsTemplatesTemplatesShell.savedItAndSharedItWith}</p>
                    ) : pendingDelete.sharedWithTeams ? (
                      <p>{localizedMessages.extracted.componentsTemplatesTemplatesShell.yourTeammatesWillNoLongerBe}</p>
                    ) : null}
                  </div>
                </DialogDescription>
              </DialogHeader>

              {deleteError ? (
                <div className="notice notice-danger" role="alert">
                  <p>{deleteError}</p>
                </div>
              ) : null}

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <ShellButton
                  disabled={isDeleting}
                  onClick={() => setPendingDelete(null)}
                  variant="secondary"
                >{localizedMessages.extracted.componentsTemplatesTemplatesShell.cancel}</ShellButton>
                <ShellButton
                  loading={isDeleting}
                  onClick={handleConfirmDelete}
                  variant="danger"
                >
                  {isDeleting ? residualMessages.residualUi.src_components_templates_templates_shell.m44656c6574696e672e2e2e : residualMessages.residualUi.src_components_templates_templates_shell.m44656c6574652074656d706c617465}
                </ShellButton>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}
