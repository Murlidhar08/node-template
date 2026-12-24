import { useAppVersion } from "@/hooks/queries/settings";

export function BuildVersion() {
  const { data: version } = useAppVersion();

  if (!version) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 opacity-40 hover:opacity-100 transition-opacity">
      <p className="text-[10px] font-bold tracking-[0.3em] text-white">
        Build v{version}
      </p>
    </div>
  );
}
