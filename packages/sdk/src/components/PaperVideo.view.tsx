import { Maximize, Pause, Play, Volume2, VolumeX } from "lucide-react";

import type { usePaperVideoState } from "./PaperVideo.state";

import { tUi } from "../Locales";
import styles from "./PaperVideo.module.scss";

export type PaperVideoViewProps = ReturnType<typeof usePaperVideoState>;

export const PaperVideoView = ({
  canFullscreen,
  canSeek,
  failed,
  fullscreen,
  muted,
  onError,
  onMedia,
  onTrackChange,
  onTrackKey,
  percentMax,
  playing,
  progress,
  rootCn,
  src,
  timeLabel,
  title,
  toggleFullscreen,
  toggleMute,
  togglePlay,
  trackValue,
  videoRef,
}: PaperVideoViewProps) =>
  failed ? (
    <div className={rootCn}>
      <p className={styles.error}>{tUi(`videoFailed`)}</p>
      <a className={styles.errorLink} href={src} rel="noreferrer" target="_blank">
        {tUi(`openFile`)}
      </a>
    </div>
  ) : (
    <div className={rootCn}>
      <video
        className={styles.media}
        onDurationChange={onMedia}
        onEnded={onMedia}
        onError={onError}
        onLoadedMetadata={onMedia}
        onPause={onMedia}
        onPlay={onMedia}
        onTimeUpdate={onMedia}
        onVolumeChange={onMedia}
        playsInline
        preload="metadata"
        ref={videoRef}
        src={src}
        title={title}
      >
        <track kind="captions" />
      </video>
      <div className={styles.bar}>
        <button
          aria-label={playing ? tUi(`pause`) : tUi(`play`)}
          className={styles.control}
          onClick={togglePlay}
          type="button"
        >
          {playing ? <Pause aria-hidden size={16} /> : <Play aria-hidden size={16} />}
        </button>
        <span className={styles.time}>{timeLabel}</span>
        <div className={styles.track}>
          <span className={styles.fill} style={{ transform: `translateY(-50%) scaleX(${progress})` }} />
          <input
            aria-label={tUi(`position`)}
            className={styles.range}
            disabled={!canSeek}
            max={percentMax}
            min={0}
            onChange={event => onTrackChange(event.currentTarget.valueAsNumber)}
            onKeyDown={onTrackKey}
            type="range"
            value={trackValue}
          />
        </div>
        <button
          aria-label={muted ? tUi(`unmute`) : tUi(`mute`)}
          className={styles.secondary}
          onClick={toggleMute}
          type="button"
        >
          {muted ? <VolumeX aria-hidden size={16} /> : <Volume2 aria-hidden size={16} />}
        </button>
        {canFullscreen ? (
          <button
            aria-label={fullscreen ? tUi(`exitFullscreen`) : tUi(`fullscreen`)}
            className={styles.secondary}
            onClick={toggleFullscreen}
            type="button"
          >
            <Maximize aria-hidden size={16} />
          </button>
        ) : undefined}
      </div>
    </div>
  );
