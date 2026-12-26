import { useState, useSyncExternalStore } from "react";
import { Loader2, Play, ListPlus, Youtube, Download, Video } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useMusicPlayer } from "@/contexts/MusicPlayerContext";
import type { VideoInfo } from "@/lib/youtube-api";
import { getSongSource, getVideoSource, downloadWithProgress, getVideoLink, getDownloadState, subscribeDownloads, type DownloadState } from "@/lib/song-download";
import { addToDownloadHistory } from "@/lib/download-history";

export function PlayOptions({ video }: { video: VideoInfo }) {
  const { playTrack, addToQueue } = useMusicPlayer();
  const track = { videoId: video.id, title: video.title, author: video.author, thumbnail: video.thumbnail, duration: video.duration };
  const song = getSongSource(video.id, video.title);
  const videoFile = getVideoSource(video.id, video.title);
  const saveToHistory = (type: "audio" | "video") =>
    addToDownloadHistory({
      videoId: video.id,
      title: video.title,
      thumbnail: video.thumbnail,
      author: video.author,
      duration: video.duration,
      type,
    });
  const songState = useSyncExternalStore(subscribeDownloads, () => getDownloadState(song.url));
  const videoKey = `video:${video.id}`;
  const videoState = useSyncExternalStore(subscribeDownloads, () => getDownloadState(videoKey));
  // Remembers which video the menu was opened for, so it closes on a new one.
  const [qualityMenuFor, setQualityMenuFor] = useState<string | null>(null);
  const showQualities = qualityMenuFor === video.id && !videoState;

  const download = async (
    source: string | (() => Promise<string>),
    filename: string,
    type: "audio" | "video",
    key?: string,
  ) => {
    try {
      const result = await downloadWithProgress(source, filename, key);
      if (result === "busy") return;
      saveToHistory(type);
      toast.success("Download complete");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Download failed");
    }
  };

  const downloadVideo = (quality: string) => {
    setQualityMenuFor(null);
    const getUrl = async () => {
      const link = await getVideoLink(video.id, quality);
      if (link.quality && link.quality !== quality) {
        toast.info(`${quality} is not available. Downloading ${link.quality} instead.`);
      }
      return link.url;
    };
    download(getUrl, videoFile.filename, "video", videoKey);
  };

  const label = (state: DownloadState | undefined, idle: string) =>
    state ? `Downloading ${state.percent}%` : idle;

  return (
    <div className="max-w-2xl mx-auto glass neon-border rounded-2xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <Button className="flex-1 gap-2 glow-cyan" onClick={() => playTrack(track)}>
          <Play className="w-4 h-4" /> Play now
        </Button>
        <Button variant="outline" className="flex-1 gap-2" onClick={() => { addToQueue([track]); toast.success("Added to queue"); }}>
          <ListPlus className="w-4 h-4" /> Add to queue
        </Button>
      </div>
      <div className="flex flex-col sm:flex-row gap-3">
        <Button variant="secondary" className="flex-1 gap-2" disabled={!!songState} onClick={() => download(song.url, song.filename, "audio")}>
          {songState ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          {label(songState, "Download song")}
        </Button>
        <Button variant="secondary" className="flex-1 gap-2" disabled={!!videoState} aria-expanded={showQualities} onClick={() => setQualityMenuFor(showQualities ? null : video.id)}>
          {videoState ? <Loader2 className="w-4 h-4 animate-spin" /> : <Video className="w-4 h-4" />}
          {label(videoState, "Download video")}
        </Button>
      </div>
      {showQualities && (
        <div className="flex items-center gap-2" role="group" aria-label="Video quality">
          {["360p", "720p", "1080p"].map((quality) => (
            <Button key={quality} variant="outline" className="flex-1" onClick={() => downloadVideo(quality)}>
              {quality}
            </Button>
          ))}
        </div>
      )}
      <a
        href={`https://www.youtube.com/watch?v=${video.id}`}
        target="_blank"
        rel="noreferrer"
        className="flex items-center justify-center gap-2 text-xs text-muted-foreground hover:text-primary"
      >
        <Youtube className="w-4 h-4" /> Streams via the official YouTube player · Open on YouTube
      </a>
    </div>
  );
}
