"use client";

import { useId } from "react";
import { useFormAction } from "./useFormAction";
import { importBackupAction, type FormResult } from "@/server/actions/app";

export function RestoreForm() {
  const [state, onSubmit, pending] = useFormAction<FormResult>(importBackupAction, undefined);
  const id = useId();
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <div>
        <label className="label" htmlFor={id + "file"}>Backup file (.json)</label>
        <input id={id + "file"} name="file" type="file" accept="application/json,.json" className="block w-full text-[14px] text-muted file:mr-3 file:h-10 file:rounded-field file:border-0 file:bg-card-2 file:px-3 file:font-semibold file:text-ink" />
      </div>
      <div>
        <label className="label" htmlFor={id + "json"}>…or paste the backup JSON (from v1: More → Backup → Copy my data)</label>
        <textarea id={id + "json"} name="json" className="field font-mono text-[12px]" spellCheck={false} />
      </div>
      <label className="flex items-start gap-2.5 text-[14px]">
        <input type="checkbox" name="confirm" className="mt-0.5 size-5 accent-[var(--color-accent)]" />
        <span>I understand this <b>replaces all current data</b> in this account.</span>
      </label>
      {state?.error ? (
        <p role="alert" className="rounded-field border border-[#4a2020] bg-[#2a1414] px-3 py-2.5 text-[14px] text-[#ffb4b4]">{state.error}</p>
      ) : null}
      <button type="submit" disabled={pending} className="h-12 rounded-field border border-line bg-card-2 font-bold disabled:opacity-60">
        {pending ? "Restoring…" : "Restore backup"}
      </button>
    </form>
  );
}
