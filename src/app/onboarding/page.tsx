import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RestoreForm } from "@/components/client/RestoreForm";
import { Disclosure, PageSkeleton } from "@/components/ui";
import { LogoutButton } from "@/components/client/LogoutButton";
import { DEFAULT_PROFILE } from "@/domain/profile";
import { getAppContext, requireUser } from "@/server/dal";
import { InterviewForm } from "./InterviewForm";

export const metadata: Metadata = { title: "Your plan" };

export default function OnboardingPage() {
  return (
    <main className="mx-auto max-w-xl px-3.5 pt-[calc(24px+env(safe-area-inset-top))] pb-16">
      <Suspense fallback={<PageSkeleton />}>
        <Interview />
      </Suspense>
    </main>
  );
}

async function Interview() {
  const user = await requireUser();
  const ctx = await getAppContext();
  const editing = !!ctx;
  // New users start blank (neutral placeholders), never with another person's answers.
  const profile = ctx?.profile ?? {
    ...DEFAULT_PROFILE,
    name: user.name,
    age: 30,
    weight: 70,
    waist: 32,
    lifts: {},
    inj: { apt: false, shoulder: false, lowback: false, knee: false, elbow: false },
    injNote: "",
    avoid: "",
  };
  return (
    <>
      <div className="text-[13px] font-semibold uppercase text-muted">{editing ? "Profile" : "Step 1 of 1"}</div>
      <h1 className="display text-[40px] uppercase">{editing ? "Redo the interview" : "Build your plan"}</h1>
      <p className="mt-2 mb-4 text-[15px] text-muted">
        {editing
          ? "Change anything that is wrong. Every target is recalculated from these answers."
          : "Answer each question, then build. Every target is calculated from these answers."}
      </p>
      {!editing ? (
        <div className="mb-4">
          <Disclosure summary="Used the single-page version before? Restore your v1 backup">
            <RestoreForm />
          </Disclosure>
        </div>
      ) : null}
      <InterviewForm profile={profile} editing={editing} />
      {!editing ? (
        <div className="mt-6 text-center">
          <LogoutButton className="text-[14px] font-semibold text-muted underline-offset-4 hover:underline" />
        </div>
      ) : (
        <p className="mt-4 text-center text-[14px]"><Link href="/more" className="text-muted">Back</Link></p>
      )}
    </>
  );
}
