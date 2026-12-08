"use client";

import { useState } from "react";
import { completeSignIn, errorText, request } from "../lib/shop";

export const fieldClass = "w-full rounded-2xl border border-line bg-surface px-4 py-3 text-sm text-heading outline-none focus:border-saffron";
export const primaryClass = "w-full rounded-full bg-saffron px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-saffron-dark disabled:opacity-60";

interface OtpReply {
  needsDetails: "email" | "phone" | null;
  channel: string;
  target?: string;
}

export function SignIn() {
  const [identifier, setIdentifier] = useState("");
  const [extra, setExtra] = useState("");
  const [name, setName] = useState("");
  const [otp, setOtp] = useState("");
  const [missing, setMissing] = useState<"email" | "phone" | null>(null);
  const [sentTo, setSentTo] = useState("");
  const [shownTo, setShownTo] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const details = () => (missing === "email" ? { email: extra.trim() } : missing === "phone" ? { phone: extra.trim() } : {});

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    run(async () => {
      if (!sentTo) {
        const reply = await request<OtpReply>("POST", "/auth/login/request", { identifier: identifier.trim(), ...details() });
        if (reply.needsDetails) {
          setMissing(reply.needsDetails);
          return;
        }
        setSentTo(identifier.trim());
        setShownTo(reply.target || identifier.trim());
        return;
      }
      const result = await request<{ token: string }>("POST", "/auth/login/verify", { identifier: sentTo, otp: otp.trim(), name: name.trim() || undefined, ...details() });
      await completeSignIn(result.token);
    });
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-3xl border border-line bg-surface p-5 sm:p-6">
      <h2 className="text-lg font-extrabold text-heading">Login or sign up</h2>
      {sentTo ? (
        <>
          <p className="text-sm text-body">Enter the code sent to {shownTo}</p>
          <input className={fieldClass} inputMode="numeric" autoComplete="one-time-code" placeholder="Code" aria-label="Code" value={otp} onChange={(e) => setOtp(e.target.value)} maxLength={6} required />
        </>
      ) : (
        <>
          <input className={fieldClass} placeholder="Email or mobile number" aria-label="Email or mobile number" value={identifier} onChange={(e) => { setIdentifier(e.target.value); setMissing(null); }} required />
          {missing ? (
            <>
              <input className={fieldClass} placeholder="Your name" aria-label="Your name" value={name} onChange={(e) => setName(e.target.value)} />
              <input className={fieldClass} type={missing === "email" ? "email" : "tel"} placeholder={missing === "email" ? "Email" : "Mobile number"} aria-label={missing === "email" ? "Email" : "Mobile number"} value={extra} onChange={(e) => setExtra(e.target.value)} required />
            </>
          ) : null}
        </>
      )}
      {error ? <p role="alert" className="text-sm font-semibold text-[#DC2626]">{error}</p> : null}
      <button type="submit" disabled={busy} className={primaryClass}>
        {busy ? "Please wait…" : sentTo ? "Verify and continue" : "Send code"}
      </button>
      {sentTo ? (
        <button type="button" onClick={() => { setSentTo(""); setOtp(""); setError(""); }} className="w-full text-sm font-bold text-saffron">
          Change email or number
        </button>
      ) : null}
    </form>
  );
}
