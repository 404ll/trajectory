import { Consent } from "@/components/sign-in";
import { page } from "@/lib/pages";
export const dynamic = "force-dynamic";
export default function ConsentPage() {
  return page(async () => <Consent />);
}
