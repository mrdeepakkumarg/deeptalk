"use client";

import { useEffect } from "react";
import { useStore } from "@/lib/store";
import OnboardingWizard from "@/components/onboarding/OnboardingWizard";
import ChatShell from "@/components/chat/ChatShell";

export default function Home() {
  const hydrated = useStore((s) => s.hydrated);
  const onboarded = useStore((s) => s.settings.onboarded);
  const hydrate = useStore((s) => s.hydrate);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  if (!hydrated) {
    return (
      <div className="flex h-dvh items-center justify-center bg-bg">
        <div className="flex items-center gap-2">
          <span className="thinking-dot animate-blink" />
          <span className="thinking-dot animate-blink [animation-delay:150ms]" />
          <span className="thinking-dot animate-blink [animation-delay:300ms]" />
        </div>
      </div>
    );
  }

  return onboarded ? <ChatShell /> : <OnboardingWizard />;
}
