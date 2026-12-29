import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  // The uploaded prototype owns the login UI during the design-first phase.
  redirect("/design-preview");
}
