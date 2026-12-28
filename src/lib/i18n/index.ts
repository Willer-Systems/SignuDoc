import { en } from "./messages/en.ts";
import { ptBR } from "./messages/pt-BR.ts";

export const messages =
  process.env.NEXT_PUBLIC_APP_LOCALE === "en" ? en : ptBR;
