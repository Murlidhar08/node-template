import { useEffect, useState } from "react";
import { getSetupStatus } from "@/api/setup.api";
import { LoadingScreen } from "@/components/loading-screen";
import { useRouter } from "@/lib/navigation";
import SetupForm from "./setup/components/setup-form";

export function SetupPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    getSetupStatus()
      .then((res) => {
        if (!active) return;
        if (!res.setupRequired) {
          router.replace("/login");
          return;
        }
        setChecking(false);
      })
      .catch(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  if (checking) return <LoadingScreen />;
  return <SetupForm />;
}
