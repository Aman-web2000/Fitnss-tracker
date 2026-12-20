"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useEffect, useId, useState } from "react";
import { login, signup, type AuthState } from "@/server/actions/auth";

export function AuthForm({ mode, signupOpen }: { mode: "login" | "signup"; signupOpen: boolean }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === "login" ? login : signup, undefined);
  const next = useSearchParams().get("next") ?? "";
  // Unique ids: Next keeps visited pages mounted (hidden), so fixed ids would collide.
  const id = useId();
  const [tz, setTz] = useState("");
  useEffect(() => {
    // Device time zone so "today" matches the user's clock.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTz(Intl.DateTimeFormat().resolvedOptions().timeZone);
  }, []);

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <h1 className="display text-[40px] uppercase">{mode === "login" ? "Sign in" : "Create account"}</h1>
      {mode === "signup" && !signupOpen ? (
        <p className="rounded-field border border-line bg-card p-3 text-[14px] text-muted">Sign-up is turned off on this server.</p>
      ) : null}
      {mode === "signup" ? (
        <div>
          <label className="label" htmlFor={id + "name"}>Name</label>
          <input id={id + "name"} name="name" className="field" autoComplete="given-name" defaultValue={state?.name} required maxLength={80} />
        </div>
      ) : null}
      <div>
        <label className="label" htmlFor={id + "email"}>Email</label>
        <input id={id + "email"} name="email" type="email" className="field" autoComplete="email" inputMode="email" defaultValue={state?.email} required />
      </div>
      <div>
        <label className="label" htmlFor={id + "password"}>Password</label>
        <input
          id={id + "password"}
          name="password"
          type="password"
          className="field"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          minLength={mode === "signup" ? 8 : undefined}
          required
        />
        {mode === "signup" ? <p className="mt-1.5 text-[12px] text-dim">At least 8 characters.</p> : null}
      </div>
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="tz" value={tz} />
      {state?.error ? (
        <p role="alert" className="rounded-field border border-[#4a2020] bg-[#2a1414] px-3 py-2.5 text-[14px] text-[#ffb4b4]">
          {state.error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending || (mode === "signup" && !signupOpen)}
        className="h-13 rounded-field bg-accent text-[16px] font-extrabold text-base transition-colors hover:bg-accent-hover disabled:opacity-60"
      >
        {pending ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
      </button>
      <p className="text-center text-[14px] text-muted">
        {mode === "login" ? (
          signupOpen ? (
            <>
              New here? <Link href="/signup" className="font-semibold text-accent">Create an account</Link>
            </>
          ) : null
        ) : (
          <>
            Already have an account? <Link href="/login" className="font-semibold text-accent">Sign in</Link>
          </>
        )}
      </p>
    </form>
  );
}
