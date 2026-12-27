"use client";
import { messages as coverageMessages } from "../../lib/i18n/index.ts";

import { messages as residualMessages } from "@/lib/i18n";


import { messages as localizedMessages } from "../../lib/i18n/index.ts";


import Link from "next/link";
import { useRef, useState, type ChangeEvent } from "react";

import { ShellButton } from "@/components/shared/form-shell";
import { PageHeader } from "@/components/shared/page-header";
import { StatusPanel } from "@/components/shared/status-panel";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  type BulkSendBatchKey,
  type BulkSendResult,
  type BulkSendRowResult,
  bulkSendBatchKeyForCheck,
  bulkSendPreviewKey,
  copyRecipientPairError,
  serializeBulkSendResultsCsv,
} from "@/lib/bulk-send-csv";
import { PERMITTED_USE_PATH } from "@/lib/permitted-uses";
import { formatReminderInterval } from "@/lib/services/reminders";
import { SIGNATURE_MEANING_DETAILS } from "@/lib/signature-meanings";
import type { UseTemplateData } from "@/lib/templates";
import {
  DEFAULT_ENVELOPE_DEADLINE_DAYS,
  DEFAULT_ENVELOPE_REMINDER_DAYS,
  ENVELOPE_DEADLINE_DAY_OPTIONS,
  ENVELOPE_REMINDER_DAY_OPTIONS,
  signatureMeanings,
  type SignatureMeaning,
} from "@/lib/types/domain";

type BulkSendRequest = {
  copyRecipients: { email: string; name: string }[] | undefined;
  csv: string;
  expiresInDays: number;
  reminderIntervalDays: number | null;
  requireEmailCode: boolean;
  signatureMeaning: SignatureMeaning | null;
};

type BulkSendShellProps = {
  errorMessage?: string;
  exampleCsv: string;
  maxRows: number;
  part11Mode?: boolean;
  template?: UseTemplateData;
};

const genericError = "Something went wrong. Please try again.";

function statusPill(status: BulkSendRowResult["status"]) {
  if (status === "sent" || status === "ok") {
    return "pill pill-success";
  }

  if (status === "failed") {
    return "pill pill-danger";
  }

  return "pill pill-warning";
}

function statusLabel(status: BulkSendRowResult["status"]) {
  if (status === "ok") {
    return "Ready";
  }

  if (status === "sent") {
    return "Sent";
  }

  if (status === "failed") {
    return "Failed";
  }

  return "Skipped";
}

function downloadResults(
  result: BulkSendResult,
  roleNames: readonly string[],
  templateName: string,
) {
  const csv = serializeBulkSendResultsCsv(result.rows, roleNames);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `${templateName.replace(/[^\w-]+/g, "-").replace(/^-|-$/g, "") || "bulk-send"}-results.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function newBulkSendBatchKey(): string {
  return crypto.randomUUID();
}

function csvColumnHelp(roleNames: readonly string[]): string {
  if (roleNames.length === 1) {
    return "For this template the header is name,email. You can add a title column. Each row becomes its own envelope.";
  }

  return `For this template name the columns after each signer: ${roleNames
    .map((name) => `${name} name, ${name} email`)
    .join("; ")}. A title column is optional.`;
}

export function BulkSendShell({
  errorMessage,
  exampleCsv,
  maxRows,
  part11Mode = false,
  template,
}: BulkSendShellProps) {
  const [csv, setCsv] = useState("");
  const [deadlineDays, setDeadlineDays] = useState(
    DEFAULT_ENVELOPE_DEADLINE_DAYS,
  );
  const [reminderDays, setReminderDays] = useState<number | null>(
    DEFAULT_ENVELOPE_REMINDER_DAYS,
  );
  const [copyName, setCopyName] = useState("");
  const [copyEmail, setCopyEmail] = useState("");
  const batchKeyRef = useRef<BulkSendBatchKey>({
    key: newBulkSendBatchKey(),
    requestKey: null,
  });
  const [requireEmailCode, setRequireEmailCode] = useState(false);
  const [signatureMeaning, setSignatureMeaning] = useState<
    SignatureMeaning | ""
  >("");
  // The preview is only valid for the exact inputs that were checked, so it
  // is stored with the request it came from and sending reuses that request.
  const [checked, setChecked] = useState<{
    key: string;
    preview: BulkSendResult;
    request: BulkSendRequest;
  } | null>(null);
  const [results, setResults] = useState<BulkSendResult | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  if (!template) {
    return (
      <div className="space-y-5">
        <PageHeader title={localizedMessages.extracted.componentsTemplatesBulkSendShell.sendToMany} />
        <StatusPanel
          action={{ href: "/templates", label: localizedMessages.extracted.componentsTemplatesBulkSendShell.backToTemplates }}
          description={
            errorMessage ??
            coverageMessages.coverageUi.src_components_templates_bulk_send_shell.m576520636f756c646e2774206c6f616420746869732074656d706c6174652e2054727920616761696e20696e2061206d6f6d656e742e
          }
          title={localizedMessages.extracted.componentsTemplatesBulkSendShell.thisTemplateCanTBeUsed}
          tone="error"
        />
      </div>
    );
  }

  const current = template;
  const roleNames = current.roles.map((role) => role.name);
  const copyError = copyRecipientPairError(copyName, copyEmail);
  const copyRecipients =
    copyError === null &&
    copyName.trim().length > 0 &&
    copyEmail.trim().length > 0
      ? [{ email: copyEmail, name: copyName }]
      : [];
  const requestBody: BulkSendRequest = {
    copyRecipients: copyRecipients.length > 0 ? copyRecipients : undefined,
    csv,
    expiresInDays: deadlineDays,
    reminderIntervalDays: reminderDays,
    requireEmailCode,
    signatureMeaning: signatureMeaning || null,
  };
  const requestKey = bulkSendPreviewKey({
    copyEmail,
    copyName,
    csv,
    expiresInDays: deadlineDays,
    reminderIntervalDays: reminderDays,
    requireEmailCode,
    signatureMeaning: signatureMeaning || null,
  });
  // A check that finishes after the inputs changed describes a different
  // batch, so it is ignored until the list is checked again.
  const preview =
    checked && checked.key === requestKey ? checked.preview : null;

  async function postBulkSend(
    request: BulkSendRequest,
    confirm: boolean,
    permittedUseConfirmed = false,
  ) {
    const response = await fetch(`/api/templates/${current.id}/bulk-send`, {
      body: JSON.stringify({
        ...request,
        batchKey: confirm ? batchKeyRef.current.key : undefined,
        confirm,
        permittedUseConfirmed,
      }),
      headers: { "content-type": "application/json" },
      method: "POST",
    });
    const payload = (await response.json().catch(() => null)) as
      (BulkSendResult & { error?: string }) | { error?: string } | null;

    if (!response.ok) {
      throw new Error(payload?.error ?? genericError);
    }

    if (!payload || !("rows" in payload) || !Array.isArray(payload.rows)) {
      throw new Error(genericError);
    }

    return payload;
  }

  async function handleCheck() {
    if (isChecking || isSending || csv.trim().length === 0) {
      return;
    }

    if (copyError) {
      setActionError(copyError);
      return;
    }

    setActionError(null);
    setResults(null);
    setIsChecking(true);

    const request = requestBody;
    const key = requestKey;

    try {
      const checkedPreview = await postBulkSend(request, false);

      batchKeyRef.current = bulkSendBatchKeyForCheck(
        batchKeyRef.current,
        key,
        newBulkSendBatchKey,
      );
      setChecked({
        key,
        preview: checkedPreview,
        request,
      });
    } catch (error) {
      setChecked(null);
      setActionError(error instanceof Error ? error.message : genericError);
    } finally {
      setIsChecking(false);
    }
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) {
      return;
    }

    const text = await file.text();

    setCsv(text);
    setChecked(null);
    setResults(null);
    setActionError(null);
  }

  async function handleConfirmSend() {
    if (isSending || !checked || !preview || preview.summary.ok === 0) {
      return;
    }

    setActionError(null);
    setIsSending(true);

    try {
      const sent = await postBulkSend(checked.request, true, true);

      setResults(sent);
      setChecked(null);
      setIsConfirming(false);
      batchKeyRef.current = {
        key: newBulkSendBatchKey(),
        requestKey: null,
      };
    } catch (error) {
      setActionError(error instanceof Error ? error.message : genericError);
    } finally {
      setIsSending(false);
    }
  }

  const readyCount = preview?.summary.ok ?? 0;

  return (
    <div className="space-y-5">
      <PageHeader
        description={`${template.name} · ${template.pageCountLabel} · ${template.fieldCountLabel}`}
        title={localizedMessages.extracted.componentsTemplatesBulkSendShell.sendToMany}
      />

      {results ? (
        <section className="panel space-y-5 p-5 sm:p-8" data-animate="enter">
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold text-(--fg)">{localizedMessages.extracted.componentsTemplatesBulkSendShell.results}</h2>
            <p className="text-sm leading-6 text-(--secondary)">
              {results.summary.sent}{localizedMessages.extracted.componentsTemplatesBulkSendShell.sent}{results.summary.skipped > 0
                ? ` · ${String(results.summary.skipped)} skipped`
                : ""}
              {results.summary.failed > 0
                ? ` · ${String(results.summary.failed)} failed`
                : ""}{localizedMessages.extracted.componentsTemplatesBulkSendShell.eachSentEnvelopeIsIndependent}</p>
          </div>
          <RowTable result={results} roleNames={roleNames} />
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <ShellButton href="/dashboard" variant="secondary">{localizedMessages.extracted.componentsTemplatesBulkSendShell.goToDocuments}</ShellButton>
            <ShellButton
              onClick={() => downloadResults(results, roleNames, current.name)}
              variant="secondary"
            >{localizedMessages.extracted.componentsTemplatesBulkSendShell.downloadResultsCsv}</ShellButton>
            <ShellButton
              onClick={() => {
                batchKeyRef.current = {
                  key: newBulkSendBatchKey(),
                  requestKey: null,
                };
                setResults(null);
                setChecked(null);
                setActionError(null);
              }}
            >{localizedMessages.extracted.componentsTemplatesBulkSendShell.sendAnotherBatch}</ShellButton>
          </div>
        </section>
      ) : (
        <form
          className="panel space-y-6 p-5 sm:p-8"
          data-animate="enter"
          data-animate-delay="1"
          onSubmit={(event) => {
            event.preventDefault();
            void handleCheck();
          }}
        >
          <div className="space-y-2">
            <h2 className="text-lg font-extrabold text-(--fg)">{localizedMessages.extracted.componentsTemplatesBulkSendShell.whoShouldSign}</h2>
            <p className="text-sm leading-6 text-(--secondary)">{localizedMessages.extracted.componentsTemplatesBulkSendShell.uploadACsvOrPasteIt}{csvColumnHelp(roleNames)}{localizedMessages.extracted.componentsTemplatesBulkSendShell.aBatchCanSendAtMost}{String(maxRows)}{localizedMessages.extracted.componentsTemplatesBulkSendShell.envelopesNothingIsCreatedUntilYou}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="btn-quiet cursor-pointer">{localizedMessages.extracted.componentsTemplatesBulkSendShell.uploadACsv}<input
                accept=".csv,text/csv,text/plain"
                aria-label={localizedMessages.extracted.componentsTemplatesBulkSendShell.uploadACsv}
                className="sr-only"
                onChange={(event) => {
                  void handleFile(event);
                }}
                type="file"
              />
            </label>
            <button
              className="btn-quiet"
              onClick={() => {
                setCsv(exampleCsv);
                setChecked(null);
                setResults(null);
                setActionError(null);
              }}
              type="button"
            >{localizedMessages.extracted.componentsTemplatesBulkSendShell.useTheExample}</button>
          </div>

          <label className="grid gap-1.5">
            <span className="text-[0.8125rem] font-semibold text-(--secondary)">{localizedMessages.extracted.componentsTemplatesBulkSendShell.csv}</span>
            <textarea
              aria-label={localizedMessages.extracted.componentsTemplatesBulkSendShell.peopleWhoShouldSign}
              className="field-input min-h-40 font-mono text-[0.8125rem] leading-6"
              onChange={(event) => {
                setCsv(event.target.value);
                setChecked(null);
                setActionError(null);
              }}
              spellCheck={false}
              value={csv}
            />
          </label>

          <div className="well space-y-4 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5">
                <span className="text-[0.8125rem] font-semibold text-(--secondary)">{localizedMessages.extracted.componentsTemplatesBulkSendShell.signingDeadline}</span>
                <select
                  className="field-input"
                  onChange={(event) =>
                    setDeadlineDays(Number(event.target.value))
                  }
                  value={deadlineDays}
                >
                  {ENVELOPE_DEADLINE_DAY_OPTIONS.map((days) => (
                    <option key={days} value={days}>
                      {days}{localizedMessages.extracted.componentsTemplatesBulkSendShell.days}</option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1.5">
                <span className="text-[0.8125rem] font-semibold text-(--secondary)">{localizedMessages.extracted.componentsTemplatesBulkSendShell.automaticReminders}</span>
                <select
                  className="field-input"
                  onChange={(event) =>
                    setReminderDays(
                      event.target.value === "off"
                        ? null
                        : Number(event.target.value),
                    )
                  }
                  value={reminderDays ?? "off"}
                >
                  <option value="off">{formatReminderInterval(null)}</option>
                  {ENVELOPE_REMINDER_DAY_OPTIONS.map((days) => (
                    <option key={days} value={days}>
                      {formatReminderInterval(days)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <p className="text-sm leading-6 text-(--secondary)">{localizedMessages.extracted.componentsTemplatesBulkSendShell.everyEnvelopeInTheBatchGets}</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5">
                <span className="text-[0.8125rem] font-semibold text-(--secondary)">{localizedMessages.extracted.componentsTemplatesBulkSendShell.copyRecipientName}</span>
                <input
                  className="field-input"
                  maxLength={120}
                  onChange={(event) => setCopyName(event.target.value)}
                  placeholder={localizedMessages.extracted.componentsTemplatesBulkSendShell.optional}
                  type="text"
                  value={copyName}
                />
              </label>
              <label className="grid gap-1.5">
                <span className="text-[0.8125rem] font-semibold text-(--secondary)">{localizedMessages.extracted.componentsTemplatesBulkSendShell.copyRecipientEmail}</span>
                <input
                  className="field-input"
                  maxLength={320}
                  onChange={(event) => setCopyEmail(event.target.value)}
                  placeholder={localizedMessages.extracted.componentsTemplatesBulkSendShell.optional}
                  type="email"
                  value={copyEmail}
                />
              </label>
            </div>
            {copyError ? (
              <p className="notice notice-danger" role="alert">
                {copyError}
              </p>
            ) : null}
            <label className="flex items-start gap-3 text-sm leading-6 text-(--secondary)">
              <Checkbox
                checked={requireEmailCode}
                className="mt-1"
                onCheckedChange={(checked) =>
                  setRequireEmailCode(checked === true)
                }
              />{localizedMessages.extracted.componentsTemplatesBulkSendShell.emailAOneTimeCodeWhen}</label>
            {part11Mode ? (
              <label className="grid max-w-md gap-1.5">
                <span className="text-[0.8125rem] font-semibold text-(--secondary)">{localizedMessages.extracted.componentsTemplatesBulkSendShell.whatEachSignatureMeans}</span>
                <select
                  className="field-input"
                  onChange={(event) =>
                    setSignatureMeaning(
                      event.target.value as SignatureMeaning | "",
                    )
                  }
                  value={signatureMeaning}
                >
                  <option value="">{localizedMessages.extracted.componentsTemplatesBulkSendShell.chooseOne}</option>
                  {signatureMeanings.map((meaning) => (
                    <option key={meaning} value={meaning}>
                      {SIGNATURE_MEANING_DETAILS[meaning].label}
                    </option>
                  ))}
                </select>
                <span className="text-sm leading-6 text-(--secondary)">{localizedMessages.extracted.componentsTemplatesBulkSendShell.part11ModeOnlyLetsPeople}</span>
              </label>
            ) : null}
          </div>

          {actionError ? (
            <div className="notice notice-danger" role="alert">
              <p>{actionError}</p>
            </div>
          ) : null}

          {preview ? (
            <div className="space-y-3">
              <p className="text-sm leading-6 text-(--secondary)">
                {readyCount} {readyCount === 1 ? "envelope" : "envelopes"}{localizedMessages.extracted.componentsTemplatesBulkSendShell.canBeSent}{preview.summary.skipped > 0
                  ? ` · ${String(preview.summary.skipped)} skipped`
                  : ""}{localizedMessages.extracted.componentsTemplatesBulkSendShell.checkTheTableBeforeConfirming}</p>
              <RowTable result={preview} roleNames={roleNames} />
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <ShellButton href="/templates" variant="secondary">{localizedMessages.extracted.componentsTemplatesBulkSendShell.cancel}</ShellButton>
            <ShellButton
              disabled={csv.trim().length === 0 || Boolean(copyError)}
              loading={isChecking}
              type="submit"
              variant="secondary"
            >
              {isChecking ? residualMessages.residualUi.src_components_templates_bulk_send_shell.m436865636b696e672e2e2e : residualMessages.residualUi.src_components_templates_bulk_send_shell.m436865636b2074686973206c697374}
            </ShellButton>
            <ShellButton
              disabled={
                !preview || readyCount === 0 || isChecking || Boolean(copyError)
              }
              onClick={() => {
                setActionError(null);
                setIsConfirming(true);
              }}
            >
              {readyCount > 0
                ? `Send ${String(readyCount)} ${readyCount === 1 ? "envelope" : "envelopes"}`
                : residualMessages.residualUi.src_components_templates_bulk_send_shell.m53656e6420656e76656c6f706573}
            </ShellButton>
          </div>
        </form>
      )}

      {isConfirming && preview ? (
        <SendManyDialog
          errorMessage={actionError}
          isSending={isSending}
          onCancel={() => {
            if (!isSending) {
              setIsConfirming(false);
            }
          }}
          onConfirm={() => {
            void handleConfirmSend();
          }}
          readyCount={readyCount}
          skippedCount={preview.summary.skipped}
          templateName={current.name}
        />
      ) : null}
    </div>
  );
}

function RowTable({
  result,
  roleNames,
}: {
  result: BulkSendResult;
  roleNames: readonly string[];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[40rem] border-separate border-spacing-y-2 text-left text-sm">
        <caption className="sr-only">
          {result.summary.sent > 0 ? residualMessages.residualUi.src_components_templates_bulk_send_shell.m42756c6b2073656e6420726573756c7473 : residualMessages.residualUi.src_components_templates_bulk_send_shell.m42756c6b2073656e642070726576696577}
        </caption>
        <thead>
          <tr className="text-[0.8125rem] text-(--secondary)">
            <th className="px-3 py-1 font-semibold">{localizedMessages.extracted.componentsTemplatesBulkSendShell.row}</th>
            <th className="px-3 py-1 font-semibold">{localizedMessages.extracted.componentsTemplatesBulkSendShell.status}</th>
            {roleNames.map((name) => (
              <th className="px-3 py-1 font-semibold" key={name}>
                {name}
              </th>
            ))}
            <th className="px-3 py-1 font-semibold">{localizedMessages.extracted.componentsTemplatesBulkSendShell.title}</th>
            <th className="px-3 py-1 font-semibold">{localizedMessages.extracted.componentsTemplatesBulkSendShell.notes}</th>
          </tr>
        </thead>
        <tbody>
          {result.rows.map((row) => (
            <tr className="well" key={row.rowNumber}>
              <td className="rounded-l-xl px-3 py-3 font-semibold">
                {row.rowNumber}
              </td>
              <td className="px-3 py-3">
                <span className={statusPill(row.status)}>
                  {statusLabel(row.status)}
                </span>
              </td>
              {row.signers.map((signer) => (
                <td className="px-3 py-3" key={signer.roleName}>
                  <span className="block font-semibold text-(--fg)">
                    {signer.name || "—"}
                  </span>
                  <span className="block text-(--secondary)">
                    {signer.email || "—"}
                  </span>
                </td>
              ))}
              <td className="px-3 py-3">{row.title}</td>
              <td className="rounded-r-xl px-3 py-3">
                {row.envelopePath ? (
                  <Link
                    className="font-semibold text-(--accent-ink) underline-offset-4 hover:underline"
                    href={row.envelopePath}
                  >{localizedMessages.extracted.componentsTemplatesBulkSendShell.openEnvelope}</Link>
                ) : null}
                {row.reason ? (
                  <p className="text-(--secondary)">{row.reason}</p>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SendManyDialog({
  errorMessage,
  isSending,
  onCancel,
  onConfirm,
  readyCount,
  skippedCount,
  templateName,
}: {
  errorMessage: string | null;
  isSending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  readyCount: number;
  skippedCount: number;
  templateName: string;
}) {
  const [isPermittedUseConfirmed, setIsPermittedUseConfirmed] = useState(false);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !isSending) {
          onCancel();
        }
      }}
    >
      <DialogContent className="max-w-md sm:p-8" showCloseButton={false}>
        <div className="space-y-4">
          <DialogHeader className="space-y-3">
            <DialogTitle>{localizedMessages.extracted.componentsTemplatesBulkSendShell.sendTheseEnvelopes}</DialogTitle>
            <DialogDescription asChild>
              <div className="space-y-3 text-sm leading-6 text-(--secondary)">
                <p>
                  &quot;{templateName}{localizedMessages.extracted.componentsTemplatesBulkSendShell.willBeSentAs}{readyCount}{" "}
                  {readyCount === 1 ? "envelope" : "envelopes"}
                  {skippedCount > 0
                    ? `, and ${String(skippedCount)} ${skippedCount === 1 ? "row" : "rows"} will be skipped`
                    : ""}{localizedMessages.extracted.componentsTemplatesBulkSendShell.eachEnvelopeIsSentOnIts}</p>
              </div>
            </DialogDescription>
          </DialogHeader>

          <label className="well block px-4 py-4">
            <span className="flex items-start gap-3">
              <Checkbox
                autoFocus
                checked={isPermittedUseConfirmed}
                className="mt-1"
                disabled={isSending}
                onCheckedChange={(checked) =>
                  setIsPermittedUseConfirmed(checked === true)
                }
              />
              <span className="text-sm leading-6 text-(--secondary)">{localizedMessages.extracted.componentsTemplatesBulkSendShell.bySendingYouConfirmTheseDocuments}{" "}
                <a
                  className="font-semibold text-(--accent-ink) underline decoration-[rgb(var(--accent-rgb)/0.35)] underline-offset-4"
                  href={PERMITTED_USE_PATH}
                  rel="noreferrer"
                  target="_blank"
                >{localizedMessages.extracted.componentsTemplatesBulkSendShell.documentThatCannotBeSignedElectronically}</a>
                .
              </span>
            </span>
          </label>

          {errorMessage ? (
            <div className="notice notice-danger" role="alert">
              <p>{errorMessage}</p>
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <ShellButton
              disabled={isSending}
              onClick={onCancel}
              variant="secondary"
            >{localizedMessages.extracted.componentsTemplatesBulkSendShell.cancel}</ShellButton>
            <ShellButton
              disabled={!isPermittedUseConfirmed}
              loading={isSending}
              onClick={onConfirm}
            >
              {isSending ? residualMessages.residualUi.src_components_templates_bulk_send_shell.m53656e64696e672e2e2e : residualMessages.residualUi.src_components_templates_bulk_send_shell.m53656e64206e6f77}
            </ShellButton>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
