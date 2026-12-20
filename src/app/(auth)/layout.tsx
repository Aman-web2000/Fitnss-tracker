export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 pt-[calc(40px+env(safe-area-inset-top))] pb-10">
      <div className="mb-8">
        <div className="flex items-center gap-2.5">
          <span className="grid size-10 place-items-center rounded-field bg-accent text-base" aria-hidden>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
              <path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12" />
            </svg>
          </span>
          <span className="display text-[26px] uppercase">PPL Fitness</span>
        </div>
        <p className="mt-3 text-muted">Train, eat and track recomposition. Push · Pull · Legs · Football.</p>
      </div>
      {children}
    </main>
  );
}
