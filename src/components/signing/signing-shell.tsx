"use client";
import { messages as coverageMessages } from "../../lib/i18n/index.ts";


import { messages as localizedMessages } from "../../lib/i18n/index.ts";


import type {
  SigningPayload,
  SigningVerificationState,
} from "@/lib/schemas/signing";
import { EmbedParentMessage } from "./embed-parent-message";
import { SignerVerificationScreen } from "./signer-verification-screen";
import { SigningStateScreen } from "./signing-state-screen";
import {
  SigningLiveShell,
  type ProviderSignatureProblem,
} from "./signing-live-shell";

type SigningUnavailableState =
  "already-signed" | "completed" | "declined" | "error" | "expired" | "voided";

type SigningShellProps = {
  /**
   * Set on an embedded signing page: the site framing it, which is told
   * when the signer signs or declines, or why the page cannot be used.
   */
  embedOrigin?: string | null;
  initialState?: SigningUnavailableState;
  record?: SigningPayload;
  savedSignature?: string | null;
  /** Set when the signer came back from a signing provider without signing. */
  signatureProblem?: ProviderSignatureProblem | null;
  canRememberSignature?: boolean;
  token: string;
  verification?: SigningVerificationState;
};

const tokenStateCopy: Record<
  SigningUnavailableState,
  { description: string; title: string }
> = {
  error: {
    title: localizedMessages.extracted.componentsSigningSigningShell.somethingWentWrongPleaseTryAgain,
    description:
      localizedMessages.extracted.componentsSigningSigningShell.weCouldnTLoadThisDocument,
  },
  expired: {
    title: localizedMessages.extracted.componentsSigningSigningShell.thisLinkHasExpired,
    description: localizedMessages.extracted.componentsSigningSigningShell.requestANewSigningLinkFrom,
  },
  "already-signed": {
    title: localizedMessages.extracted.componentsSigningSigningShell.youVeAlreadyFinished,
    description:
      localizedMessages.extracted.componentsSigningSigningShell.youAlreadySignedOrApprovedThis,
  },
  completed: {
    title: localizedMessages.extracted.componentsSigningSigningShell.thisEnvelopeHasBeenCompleted,
    description:
      localizedMessages.extracted.componentsSigningSigningShell.everyoneHasSignedThisDocumentNo,
  },
  voided: {
    title: localizedMessages.extracted.componentsSigningSigningShell.thisEnvelopeHasBeenVoided,
    description:
      localizedMessages.extracted.componentsSigningSigningShell.theSenderCancelledThisDocumentNo,
  },
  declined: {
    title: localizedMessages.extracted.componentsSigningSigningShell.thisEnvelopeHasBeenDeclined,
    description:
      localizedMessages.extracted.componentsSigningSigningShell.aSignerDeclinedOrAnApprover,
  },
};

export function SigningShell({
  embedOrigin = null,
  initialState,
  record,
  savedSignature = null,
  signatureProblem,
  canRememberSignature = false,
  token,
  verification,
}: SigningShellProps) {
  if (record) {
    return (
      <SigningLiveShell
        embedOrigin={embedOrigin}
        record={record}
        savedSignature={savedSignature}
        signatureProblem={signatureProblem}
        canRememberSignature={canRememberSignature}
      />
    );
  }

  if (verification) {
    return <SignerVerificationScreen state={verification} token={token} />;
  }

  const state = initialState ?? "error";
  const tokenState = tokenStateCopy[state];

  return (
    <>
      {embedOrigin ? (
        <EmbedParentMessage
          message={{ state, type: "signudoc:error" }}
          origin={embedOrigin}
        />
      ) : null}
      <SigningStateScreen
        description={
          embedOrigin && state === "expired"
            ? coverageMessages.coverageUi.src_components_signing_signing_shell.m41736b207468652061707020796f7520617265207573696e6720666f722061206e6577207369676e696e67206c696e6b2e
            : tokenState.description
        }
        title={tokenState.title}
      />
    </>
  );
}
