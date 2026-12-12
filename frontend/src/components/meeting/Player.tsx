"use client";

import { Mic, Pause, Play, RotateCcw, RotateCw } from "lucide-react";
import { formatTime } from "@/lib/time";
import type { Topic } from "@/lib/meetingApi";

const SPEEDS = [1, 1.25, 1.5, 2];

// Real audio/video is out of scope, so this player simulates playback with a clock.
// It exposes the same controls a real <audio> element would.
export default function Player({
  duration,
  time,
  playing,
  speed,
  topics,
  onTogglePlay,
  onSeek,
  onSpeed,
}: {
  duration: number;
  time: number;
  playing: boolean;
  speed: number;
  topics: Topic[];
  onTogglePlay: () => void;
  onSeek: (sec: number) => void;
  onSpeed: (s: number) => void;
}) {
  const nextSpeed = () => onSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]);
  const pct = duration > 0 ? (time / duration) * 100 : 0;

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-panel">
      <div className="relative grid h-44 place-items-center bg-gradient-to-br from-brand-soft via-panel to-app">
        <button
          onClick={onTogglePlay}
          aria-label={playing ? "Pause" : "Play"}
          className="grid h-14 w-14 place-items-center rounded-full bg-brand shadow-lg transition hover:bg-brand-hover"
        >
          {playing ? <Pause size={24} /> : <Play size={24} className="translate-x-0.5" />}
        </button>
        <span className="absolute bottom-3 left-4 inline-flex items-center gap-1.5 text-xs text-muted">
          <Mic size={13} /> Placeholder player (no recording attached)
        </span>
      </div>

      <div className="px-4 pb-4 pt-3">
        <div className="relative">
          <input
            type="range"
            min={0}
            max={duration}
            step={1}
            value={Math.min(time, duration)}
            onChange={(e) => onSeek(Number(e.target.value))}
            aria-label="Seek"
            className="h-1.5 w-full cursor-pointer accent-violet-500"
          />
          {/* chapter ticks from the meeting topics */}
          {duration > 0 &&
            topics.map((t) => (
              <span
                key={t.id}
                title={t.title}
                className="pointer-events-none absolute top-3 h-1.5 w-0.5 rounded bg-brand-text/70"
                style={{ left: `${(t.start_sec / duration) * 100}%` }}
              />
            ))}
        </div>

        <div className="mt-3 flex items-center justify-between text-sm text-soft">
          <span className="tabular-nums">
            {formatTime(time)} / {formatTime(duration)}
            <span className="ml-2 text-xs text-muted">{Math.round(pct)}%</span>
          </span>
          <div className="flex items-center gap-1">
            <button onClick={() => onSeek(Math.max(0, time - 10))} aria-label="Back 10 seconds" className="rounded-md p-2 hover:bg-raised">
              <RotateCcw size={17} />
            </button>
            <button onClick={onTogglePlay} aria-label={playing ? "Pause" : "Play"} className="rounded-md p-2 hover:bg-raised">
              {playing ? <Pause size={17} /> : <Play size={17} />}
            </button>
            <button onClick={() => onSeek(Math.min(duration, time + 10))} aria-label="Forward 10 seconds" className="rounded-md p-2 hover:bg-raised">
              <RotateCw size={17} />
            </button>
            <button onClick={nextSpeed} className="ml-1 w-12 rounded-md border border-line py-1 text-xs hover:bg-raised">
              {speed}x
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
