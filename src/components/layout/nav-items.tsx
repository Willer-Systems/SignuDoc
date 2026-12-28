import { messages as localizedMessages } from "../../lib/i18n/index.ts";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type ShellNavItem = {
  href: string;
  label: string;
};

export const primaryNavItems: ShellNavItem[] = [
  { href: "/dashboard", label: localizedMessages.extracted.componentsLayoutNavItems.documents },
  { href: "/templates", label: localizedMessages.extracted.componentsLayoutNavItems.templates },
  { href: "/envelopes/new", label: localizedMessages.extracted.componentsLayoutNavItems.newEnvelope },
  { href: "/settings", label: localizedMessages.extracted.componentsLayoutNavItems.settings },
];

export const ChevronLeftIcon = ChevronLeft;

export const ChevronRightIcon = ChevronRight;
