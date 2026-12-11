import { redirect } from "next/navigation";

// Payments became Rents; keep old links working.
export default function PaymentsRedirect() {
  redirect("/rents");
}
