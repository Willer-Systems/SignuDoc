"use client";
import { messages as coverageMessages } from "../../lib/i18n/index.ts";


import { messages as localizedMessages } from "../../lib/i18n/index.ts";


import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";
import { cn } from "@/lib/cn";

type LandingSessionActionProps = {
  className?: string;
  /** "inverse" is for a button that sits on the violet closing panel. */
  tone?: "default" | "inverse";
};

export function LandingSessionPrimaryAction({
  className,
  tone = "default",
}: LandingSessionActionProps) {
  const { data: session } = authClient.useSession();
  const authenticated = !!session;

  return (
    <Link
      className={cn(
        tone === "inverse"
          ? cn(
              buttonVariants({ size: "lg", variant: "outline" }),
              "border-transparent bg-white text-(--accent-ink) hover:border-transparent hover:bg-(--accent-soft)",
            )
          : buttonVariants({ size: "lg" }),
        className,
      )}
      href={authenticated ? "/dashboard" : "/signup"}
      prefetch
    >
      {authenticated ? coverageMessages.coverageUi.src_components_landing_landing_session_actions.m476f20746f2064617368626f617264 : coverageMessages.coverageUi.src_components_landing_landing_session_actions.m53746172742066726565}
    </Link>
  );
}

export function LandingSessionLoginAction({
  className,
  tone = "default",
}: LandingSessionActionProps) {
  const { data: session } = authClient.useSession();

  if (session) {
    return null;
  }

  return (
    <Link
      className={cn(
        buttonVariants({ size: "lg", variant: "outline" }),
        tone === "inverse" &&
          "border-white/45 bg-transparent text-white hover:border-white hover:bg-white/10",
        className,
      )}
      href="/login"
      prefetch
    >{localizedMessages.extracted.componentsLandingLandingSessionActions.logIn}</Link>
  );
}
