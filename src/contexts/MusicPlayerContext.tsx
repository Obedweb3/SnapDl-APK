import { createContext, useContext, useState, useRef, useCallback, useEffect, type ReactNode } from "react";
import { SearchResult } from "@/lib/youtube-api";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { addToListeningHistory } from "@/lib/listening-history";

export interface Track {
  videoId: string;
  title: string;
  author: string;
  thumbnail: string;
  duration?: string;
}

interface MusicPlayerState {
  queue: Track[];
  currentIndex: number;
  isPlaying: boolean;
  isLoadingTrack: boolean;
  currentTime: number;
  duration: number;
  volume: number;
}

interface MusicPlayerContextType extends MusicPlayerState {
  playTrack: (track: Track, queue?: Track[]) => void;
  playFromResults: (results: SearchResult[], startIndex?: number) => void;
  playAt: (index: number) => void;
  next: () => void;
  prev: () => void;
  togglePlay: () => void;
  seek: (time: number) => void;
  setVolume: (vol: number) => void;
  addToQueue: (tracks: Track[]) => void;
  removeFromQueue: (index: number) => void;
  clearQueue: () => void;
  currentTrack: Track | null;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window { YT?: any; onYouTubeIframeAPIReady?: () => void }
}

let ytApiPromise: Promise<any> | null = null;
function loadYouTubeApi(): Promise<any> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise((resolve) => {
    const prevCb = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prevCb?.(); resolve(window.YT); };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(s);
  });
  return ytApiPromise;
}

const MusicPlayerContext = createContext<MusicPlayerContextType | null>(null);

export function useMusicPlayer() {
  const ctx = useContext(MusicPlayerContext);
  if (!ctx) throw new Error("useMusicPlayer must be used within MusicPlayerProvider");
  return ctx;
}

export function MusicPlayerProvider({ children }: { children: ReactNode }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<any>(null);
  const readyRef = useRef<Promise<any> | null>(null);
  const [state, setState] = useState<MusicPlayerState>({
    queue: [], currentIndex: -1, isPlaying: false, isLoadingTrack: false,
    currentTime: 0, duration: 0, volume: 1,
  });
  const stateRef = useRef(state);
  stateRef.current = state;
  const [autoFetchedArtist, setAutoFetchedArtist] = useState("");

  const currentTrack = state.currentIndex >= 0 && state.currentIndex < state.queue.length
    ? state.queue[state.currentIndex] : null;

  const advance = useCallback((delta: number) => {
    const s = stateRef.current;
    const idx = s.currentIndex + delta;
    if (idx >= 0 && idx < s.queue.length) loadIndexRef.current(idx);
    else setState((p) => ({ ...p, isPlaying: false }));
  }, []);

  const getPlayer = useCallback((): Promise<any> => {
    if (readyRef.current) return readyRef.current;
    readyRef.current = loadYouTubeApi().then((YT) => new Promise((resolve) => {
      const el = document.createElement("div");
      hostRef.current?.appendChild(el);
      const p = new YT.Player(el, {
        width: "100%", height: "100%",
        playerVars: { autoplay: 1, controls: 1, playsinline: 1, rel: 0 },
        events: {
          onReady: () => { playerRef.current = p; resolve(p); },
          onStateChange: (e: any) => {
            const S = YT.PlayerState;
            if (e.data === S.PLAYING) {
              setState((s) => ({ ...s, isPlaying: true, isLoadingTrack: false, duration: p.getDuration() || 0 }));
            } else if (e.data === S.PAUSED) {
              setState((s) => ({ ...s, isPlaying: false }));
            } else if (e.data === S.ENDED) {
              advance(1);
            }
          },
          onError: () => {
            const t = stateRef.current.queue[stateRef.current.currentIndex];
            toast.error(`"${t?.title ?? "Track"}" can't be played here. Skipping…`);
            setState((s) => ({ ...s, isLoadingTrack: false }));
            setTimeout(() => advance(1), 400);
          },
        },
      });
    }));
    return readyRef.current;
  }, [advance]);

  const loadIndex = useCallback(async (index: number) => {
    const track = stateRef.current.queue[index];
    if (!track) return;
    setState((s) => ({ ...s, currentIndex: index, isLoadingTrack: true, currentTime: 0, duration: 0 }));
    addToListeningHistory(track);
    const p = await getPlayer();
    p.setVolume(Math.round(stateRef.current.volume * 100));
    p.loadVideoById(track.videoId);
  }, [getPlayer]);
  const loadIndexRef = useRef(loadIndex);
  loadIndexRef.current = loadIndex;

  const setQueueAndPlay = useCallback((queue: Track[], idx: number) => {
    stateRef.current = { ...stateRef.current, queue };
    setState((s) => ({ ...s, queue }));
    loadIndex(idx);
  }, [loadIndex]);

  const playTrack = useCallback((track: Track, queue?: Track[]) => {
    const q = queue || [track];
    const idx = Math.max(0, q.findIndex((t) => t.videoId === track.videoId));
    setQueueAndPlay(q, idx);
    if (track.author) setAutoFetchedArtist("");
  }, [setQueueAndPlay]);

  const playFromResults = useCallback((results: SearchResult[], startIndex = 0) => {
    const tracks: Track[] = results.map((r) => ({
      videoId: r.videoId, title: r.title, author: r.author, thumbnail: r.thumbnail, duration: r.duration,
    }));
    if (tracks[0]?.author) setAutoFetchedArtist(tracks[0].author);
    setQueueAndPlay(tracks, startIndex);
  }, [setQueueAndPlay]);

  const playAt = useCallback((i: number) => loadIndex(i), [loadIndex]);
  const next = useCallback(() => advance(1), [advance]);
  const prev = useCallback(() => {
    if (stateRef.current.currentTime > 3 && playerRef.current) {
      playerRef.current.seekTo(0, true);
      return;
    }
    advance(-1);
  }, [advance]);

  const togglePlay = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;
    if (stateRef.current.isPlaying) p.pauseVideo(); else p.playVideo();
  }, []);

  const seek = useCallback((time: number) => {
    playerRef.current?.seekTo(time, true);
    setState((s) => ({ ...s, currentTime: time }));
  }, []);

  const setVolume = useCallback((vol: number) => {
    playerRef.current?.setVolume(Math.round(vol * 100));
    setState((s) => ({ ...s, volume: vol }));
  }, []);

  const addToQueue = useCallback((tracks: Track[]) => {
    setState((s) => ({ ...s, queue: [...s.queue, ...tracks] }));
  }, []);

  const removeFromQueue = useCallback((index: number) => {
    setState((s) => {
      if (index === s.currentIndex) return s;
      const queue = s.queue.filter((_, i) => i !== index);
      return { ...s, queue, currentIndex: index < s.currentIndex ? s.currentIndex - 1 : s.currentIndex };
    });
  }, []);

  const clearQueue = useCallback(() => {
    playerRef.current?.stopVideo();
    setState((s) => ({ ...s, queue: [], currentIndex: -1, isPlaying: false, isLoadingTrack: false, currentTime: 0, duration: 0 }));
  }, []);

  // Poll playback time
  useEffect(() => {
    if (!state.isPlaying) return;
    const id = setInterval(() => {
      const p = playerRef.current;
      if (p?.getCurrentTime) setState((s) => ({ ...s, currentTime: p.getCurrentTime() || 0, duration: p.getDuration() || s.duration }));
    }, 500);
    return () => clearInterval(id);
  }, [state.isPlaying]);

  // Auto-fetch more songs by the artist near the end of the queue
  useEffect(() => {
    const remaining = state.queue.length - state.currentIndex - 1;
    if (remaining > 1 || state.currentIndex < 0 || !currentTrack?.author) return;
    const artist = currentTrack.author;
    if (autoFetchedArtist === artist) return;
    setAutoFetchedArtist(artist);
    supabase.functions.invoke("youtube-api", { body: { searchQuery: `${artist} songs` } })
      .then(({ data }) => {
        const existing = new Set(stateRef.current.queue.map((t) => t.videoId));
        const fresh: Track[] = (data?.searchResults || [])
          .filter((r: SearchResult) => !existing.has(r.videoId))
          .map((r: SearchResult) => ({ videoId: r.videoId, title: r.title, author: r.author, thumbnail: r.thumbnail, duration: r.duration }));
        if (fresh.length) {
          addToQueue(fresh);
          toast.success(`Added ${fresh.length} more songs by ${artist}`);
        }
      }).catch(() => {});
  }, [state.currentIndex, state.queue.length, currentTrack?.author, autoFetchedArtist, addToQueue]);

  return (
    <MusicPlayerContext.Provider
      value={{ ...state, playTrack, playFromResults, playAt, next, prev, togglePlay, seek, setVolume, addToQueue, removeFromQueue, clearQueue, currentTrack }}
    >
      {/* Official YouTube player. It stays mounted so playback survives page changes. */}
      <div
        ref={hostRef}
        className={
          currentTrack
            ? "fixed bottom-24 right-2 z-[45] h-[200px] w-[356px] max-w-[calc(100vw-1rem)] sm:h-[203px] sm:w-[360px] overflow-hidden rounded-xl border border-primary/40 bg-black shadow-2xl"
            : "fixed bottom-0 right-0 h-[200px] w-[200px] opacity-0 pointer-events-none -z-10 overflow-hidden"
        }
      />
      {children}
    </MusicPlayerContext.Provider>
  );
}
