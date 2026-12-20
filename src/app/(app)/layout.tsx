import { BottomNav } from "@/components/client/BottomNav";
import { RestTimerProvider } from "@/components/client/RestTimer";
import { ToastProvider } from "@/components/client/Toast";

/*
 * App shell. Static (prerendered): no session read here, so the chrome loads
 * instantly; each page streams its per-user content inside <Suspense>.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <ToastProvider>
      <RestTimerProvider>
        <main className="mx-auto flex max-w-xl flex-col gap-3.5 px-3.5 pt-[calc(20px+env(safe-area-inset-top))] pb-[calc(170px+env(safe-area-inset-bottom))]">
          {children}
        </main>
        <BottomNav />
      </RestTimerProvider>
    </ToastProvider>
  );
}
