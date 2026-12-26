import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { supabase } from "@/integrations/supabase/client";
import { youtubeWatchUrl } from "@/lib/youtube-api";

const API_BASE = "https://apis.obedtech.co.ke/api/v1";

export function getSongSource(videoId: string, title: string) {
  const name = title.replace(/[\\/:*?"<>|]/g, " ").replace(/\s+/g, " ").trim().slice(0, 180) || "song";
  return {
    url: `${API_BASE}/youtube/download?url=${encodeURIComponent(youtubeWatchUrl(videoId))}&type=audio`,
    // The extension is corrected once the server reports the real file type.
    filename: `${name}.m4a`,
  };
}

export function getVideoSource(videoId: string, title: string) {
  const name = title.replace(/[\\/:*?"<>|]/g, " ").replace(/\s+/g, " ").trim().slice(0, 180) || "video";
  return {
    url: `${API_BASE}/youtube/download?url=${encodeURIComponent(youtubeWatchUrl(videoId))}&type=video`,
    filename: `${name}.mp4`,
  };
}

const proxiedUrl = (url: string, filename: string) =>
  `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/proxy-download` +
  `?url=${encodeURIComponent(url)}&filename=${encodeURIComponent(filename)}&download=1`;

/** Asks the backend for a video link at the requested quality. */
export async function getVideoLink(videoId: string, quality: string) {
  const { data, error } = await supabase.functions.invoke("cobalt-download", {
    body: { url: youtubeWatchUrl(videoId), mode: "video", quality },
  });
  if (error || !data?.url) throw new Error(data?.error || `Could not get a ${quality} link. Try another quality.`);
  return { url: proxiedUrl(data.url, "video.mp4"), quality: typeof data.quality === "string" ? data.quality : undefined };
}

/** Android app only: saves a file to the phone and reports 1-100. */
async function saveOnPhone(url: string, filename: string, report: (percent: number) => void) {
  await Filesystem.requestPermissions();
  const listener = await Filesystem.addListener("progress", (status) => {
    if (status.url === url && status.contentLength > 0) {
      report(Math.min(99, (status.bytes / status.contentLength) * 100));
    }
  });
  try {
    await Filesystem.downloadFile({
      url,
      path: `SnapDL/${filename}`,
      directory: Directory.Documents,
      recursive: true,
      progress: true,
    });
    report(100);
  } finally {
    await listener.remove();
  }
}

export type DownloadState = {
  name: string;
  /** Always 1-100. Estimated while preparing, or if the server sends no file size. */
  percent: number;
};

// Kept outside React so progress survives switching between songs.
const active = new Map<string, DownloadState>();
let snapshot: [string, DownloadState][] = [];
const listeners = new Set<() => void>();

const setState = (key: string, state: DownloadState | null) => {
  if (state) active.set(key, state);
  else active.delete(key);
  snapshot = Array.from(active);
  listeners.forEach((listener) => listener());
};

export const getDownloadState = (key: string) => active.get(key);
export const getAllDownloads = () => snapshot;

export function subscribeDownloads(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const EXTENSIONS: Record<string, string> = {
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/webm": "webm",
  "video/mp4": "mp4",
  "video/webm": "webm",
};

/**
 * Downloads a file inside the page while counting 1-100%, then saves it.
 */
export async function downloadWithProgress(
  source: string | (() => Promise<string>),
  filename: string,
  key = String(source),
): Promise<"saved" | "busy"> {
  if (active.has(key)) return "busy";

  const name = filename.replace(/\.[a-z0-9]+$/i, "");
  let percent = 1;
  // The count never goes backwards.
  const report = (value: number) => {
    percent = Math.max(percent, Math.min(100, Math.floor(value)));
    setState(key, { name, percent });
  };
  report(1);
  // Nothing to measure until the server answers, so creep towards 10%.
  const creep = window.setInterval(() => report(Math.min(10, percent + 1)), 700);

  try {
    const url = typeof source === "string" ? source : await source();

    // In the Android app, the native side downloads straight to Documents/SnapDL.
    if (Capacitor.isNativePlatform()) {
      window.clearInterval(creep);
      await saveOnPhone(url, filename, report);
      await new Promise((resolve) => window.setTimeout(resolve, 1200));
      return "saved";
    }

    let response: Response;
    try {
      response = await fetch(url);
    } catch (error) {
      // A direct link the page may not read (CORS): go through our proxy.
      const proxyBase = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/proxy-download`;
      if (url.startsWith(proxyBase)) throw error;
      response = await fetch(proxiedUrl(url, filename));
    }
    window.clearInterval(creep);

    const type = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (!response.ok || !response.body || type === "application/json" || type.startsWith("text/")) {
      throw new Error(`Download failed (${response.status})`);
    }

    const total = Number(response.headers.get("content-length")) || 0;
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let receivedBytes = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      receivedBytes += value.byteLength;
      const next = total
        ? Math.min(99, (receivedBytes / total) * 100)
        : // No size from the server: an estimate that slows as it nears 95%.
          95 * (1 - Math.exp(-receivedBytes / 4_000_000));
      if (Math.floor(next) > percent) report(next);
    }

    if (!receivedBytes || (total && receivedBytes < total)) {
      throw new Error("The download was cut off. Please try again.");
    }

    const ext = EXTENSIONS[type];
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(chunks, { type }));
    link.download = ext ? filename.replace(/\.[a-z0-9]+$/i, `.${ext}`) : filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 60_000);

    report(100);
    await new Promise((resolve) => window.setTimeout(resolve, 1200));
    return "saved";
  } finally {
    window.clearInterval(creep);
    setState(key, null);
  }
}
