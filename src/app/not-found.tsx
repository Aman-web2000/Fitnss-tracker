import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 pt-[env(safe-area-inset-top)]">
      <div className="text-[13px] font-semibold uppercase text-muted">404</div>
      <h1 className="display text-[48px] uppercase">Off the plan</h1>
      <p className="mt-2 text-muted">That page doesn’t exist.</p>
      <Link href="/today" className="mt-6 grid h-12 place-items-center rounded-field bg-accent font-extrabold text-base">
        Back to today
      </Link>
    </main>
  );
}
