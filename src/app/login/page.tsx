"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Field, Input } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { toast } from "@/lib/ui";
import { DemoBanner, ResetDemoDialog } from "@/components/AppShell";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("demo@rentdesk.app");
  const [password, setPassword] = useState("demo1234");
  const [busy, setBusy] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      <DemoBanner />
      <div className="grid flex-1 lg:grid-cols-2">
        <div className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-12 text-white lg:flex">
          <span className="flex items-center gap-2 text-[20px] font-bold">
            <span className="inline-block h-[28px] w-[28px] rounded-[8px] bg-accent" aria-hidden="true" />
            RentDesk
          </span>
          <div className="relative z-10 max-w-md">
            <h2 className="text-[30px] font-bold leading-tight">Every unit, tenant and rial in one place.</h2>
            <p className="mt-3 text-sidebar-text">Track rent, contracts and documents across your Muscat properties, and see who still owes this month at a glance.</p>
            <ul className="mt-8 space-y-3 text-[14px] text-[#d7e6e1]">
              {["Live rent collection and overdue tracking", "Contract renewals before they lapse", "Tenant records and documents together"].map((t) => (
                <li key={t} className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent/20 text-accent">
                    <Icon name="check" size={14} strokeWidth={2.4} />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="text-xs text-sidebar-text">Muscat, Sultanate of Oman</div>
          <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-sidebar-active" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-10 right-24 h-48 w-48 rounded-full bg-accent/15" aria-hidden="true" />
        </div>

        <div className="flex items-center justify-center px-4 py-12">
          <form
            className="w-full max-w-sm"
            onSubmit={(e) => {
              e.preventDefault();
              setBusy(true);
              router.push("/dashboard");
              toast("Signed in. Welcome back, Khalid");
            }}
          >
            <span className="mb-8 flex items-center gap-2 text-[20px] font-bold text-sidebar lg:hidden">
              <span className="inline-block h-[28px] w-[28px] rounded-[8px] bg-accent" aria-hidden="true" />
              RentDesk
            </span>
            <h1 className="text-[24px] font-bold">Sign in</h1>
            <p className="mt-1 text-muted">Welcome back. Use the demo account below.</p>
            <div className="mt-7 space-y-4">
              <Field label="Email" htmlFor="email">
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
              </Field>
              <Field label="Password" htmlFor="password">
                <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
              </Field>
            </div>
            <Button type="submit" variant="primary" className="mt-6 w-full py-[11px]" disabled={busy}>
              {busy ? "Signing in…" : "Sign in to demo"}
            </Button>
            <p className="mt-4 rounded-lg bg-brand-soft px-3.5 py-2.5 text-[13px] text-brand">
              Demo prototype: no real account is checked. Any details will work.
            </p>
          </form>
        </div>
      </div>
      <ResetDemoDialog />
    </div>
  );
}
