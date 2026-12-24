import { useEffect } from "react";
import { getSetupStatus } from "@/api/setup.api";
import { LoadingScreen } from "@/components/loading-screen";
import { useRouter } from "@/lib/navigation";

export function HomePage() {
  const router = useRouter();

  useEffect(() => {
    let active = true;
    getSetupStatus()
      .then((res) => {
        if (!active) return;
        router.replace(res.setupRequired ? "/setup" : "/welcome");
      })
      .catch(() => {
        if (!active) return;
        router.replace("/welcome");
      });
    return () => {
      active = false;
    };
  }, [router]);

  return <LoadingScreen />;
}
