/** @jsxImportSource react */
'use client';

import { Pause, Play } from 'lucide-react';
import { useUi } from '../i18n';
import { cn, focusRing } from '../lib/cn';

export type VoiceNoteBubbleProps = {
  /** Seconds. */
  duration: number;
  /** What the assistant heard — always shown so the owner can check it. */
  transcript: string;
  /** 0–1 amplitudes for the waveform. */
  waveform?: number[];
  playing?: boolean;
  onTogglePlay?: () => void;
  from?: 'assistant' | 'owner';
  className?: string;
};

const formatDuration = (s: number) =>
  `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const DEFAULT_WAVE = [
  0.3, 0.6, 0.9, 0.5, 0.7, 1, 0.4, 0.8, 0.6, 0.3, 0.9, 0.5, 0.7, 0.4, 0.8, 0.6, 1, 0.5, 0.3, 0.7,
  0.5, 0.4,
];

export function VoiceNoteBubble({
  duration,
  transcript,
  waveform = DEFAULT_WAVE,
  playing = false,
  onTogglePlay,
  from = 'owner',
  className,
}: VoiceNoteBubbleProps) {
  const { t } = useUi();
  const owner = from === 'owner';
  return (
    <figure
      className={cn(
        'flex max-w-[300px] flex-col gap-1',
        owner ? 'items-end self-end' : 'items-start self-start',
        className,
      )}
    >
      <div
        className={cn(
          'flex items-center gap-3 rounded-2xl px-3 py-2',
          owner ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground',
        )}
      >
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={playing ? t('pauseVoiceNote') : t('playVoiceNote')}
          className={cn(
            'inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full',
            owner ? 'bg-primary-foreground text-primary' : 'bg-background text-foreground',
            focusRing,
          )}
        >
          {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
        </button>
        <span aria-hidden className="flex h-6 items-center gap-[3px]">
          {waveform.map((amp, i) => (
            <span
              key={i}
              className="w-[3px] rounded-full bg-current opacity-80"
              style={{ height: `${Math.max(15, amp * 100)}%` }}
            />
          ))}
        </span>
        <span className="text-caption">
          <span className="sr-only">{t('voiceNote', { duration: formatDuration(duration) })}</span>
          <span aria-hidden>{formatDuration(duration)}</span>
        </span>
      </div>
      <figcaption className="text-caption text-muted-foreground italic">“{transcript}”</figcaption>
    </figure>
  );
}
