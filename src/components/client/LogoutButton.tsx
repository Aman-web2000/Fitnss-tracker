"use client";

import { useTransition } from "react";
import { logout } from "@/server/actions/auth";

export function LogoutButton({ className }: { className?: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await logout();
          window.location.replace("/login"); // full reload drops every preserved page
        })
      }
      className={className}
    >
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}
