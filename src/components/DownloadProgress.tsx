import { useSyncExternalStore } from "react";
import { Progress } from "@/components/ui/progress";
import { getAllDownloads, subscribeDownloads } from "@/lib/song-download";

export function DownloadProgress() {
  const downloads = useSyncExternalStore(subscribeDownloads, getAllDownloads);
  if (!downloads.length) return null;

  return (
    <div className="fixed top-24 right-2 z-[60] w-72 max-w-[calc(100vw-1rem)] space-y-2">
      {downloads.map(([key, { name, percent }]) => (
        <div key={key} className="rounded-xl border border-primary/40 bg-background/95 p-3 shadow-xl">
          <div className="mb-2 flex justify-between gap-2 text-xs">
            <span className="truncate">{name}</span>
            <span className="font-mono text-primary">{percent}%</span>
          </div>
          <Progress value={percent} className="h-1.5" />
        </div>
      ))}
    </div>
  );
}
