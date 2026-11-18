"use client";

import { useEffect } from "react";
import { useRouter } from "@/i18n/navigation";
import { isOnboardingFinished } from "@/lib/onboarding";

/** Layar awal: langsung arahkan ke Today bila onboarding sudah selesai, kalau belum ke Onboarding. */
export function StartRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace(isOnboardingFinished() ? "/today" : "/onboarding");
  }, [router]);

  return null;
}
