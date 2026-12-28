import { permanentRedirect } from "next/navigation";
import { PERMITTED_USE_PATH } from "@/lib/permitted-uses";

export default function ElectronicSignaturesPage() {
  permanentRedirect(PERMITTED_USE_PATH);
}
