/* eslint-disable functional/no-expression-statements */
import { _ } from "@snappy/core";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";

import type { PaperVideoProps } from "./PaperVideo";

import styles from "./PaperVideo.module.scss";

const secondsPerMinute = 60;
const percentMax = 100;

const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return `—:—`;
  }
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / secondsPerMinute);
  const rest = total % secondsPerMinute;

  return `${minutes}:${rest.toString().padStart(2, `0`)}`;
};

const knownDuration = (value: number) => Number.isFinite(value) && value > 0;
const seekStepSec = 5;

export const usePaperVideoState = ({ cn, src, title }: PaperVideoProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(Number.NaN);
  const [failed, setFailed] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const canSeek = knownDuration(duration);
  const progress = canSeek ? Math.min(1, Math.max(0, current / duration)) : 0;
  const timeLabel = `${formatTime(current)} / ${formatTime(duration)}`;
  const rootCn = _.cn(styles.root, cn);
  const canFullscreen = typeof document !== `undefined` && document.fullscreenEnabled;

  const syncFromMedia = () => {
    const video = videoRef.current;
    if (video === null) {
      return;
    }
    setPlaying(!video.paused && !video.ended);
    setMuted(video.muted || video.volume === 0);
    setCurrent(Number.isFinite(video.currentTime) ? video.currentTime : 0);
    setDuration(video.duration);
  };

  const togglePlay = () => {
    const video = videoRef.current;
    if (video === null || failed) {
      return;
    }
    if (video.paused || video.ended) {
      void video.play().catch(syncFromMedia);
    } else {
      video.pause();
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (video === null) {
      return;
    }
    video.muted = !video.muted;
    syncFromMedia();
  };

  const onTrackChange = (value: number) => {
    const video = videoRef.current;
    if (video === null || !canSeek) {
      return;
    }
    video.currentTime = (Math.min(percentMax, Math.max(0, value)) / percentMax) * duration;
    syncFromMedia();
  };

  const seekBy = (delta: number) => {
    const video = videoRef.current;
    if (video === null || !canSeek) {
      return;
    }
    video.currentTime = Math.min(duration, Math.max(0, video.currentTime + delta));
    syncFromMedia();
  };

  const onTrackKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!canSeek) {
      return;
    }
    if (event.key === `ArrowRight` || event.key === `ArrowUp`) {
      event.preventDefault();
      seekBy(seekStepSec);

      return;
    }
    if (event.key === `ArrowLeft` || event.key === `ArrowDown`) {
      event.preventDefault();
      seekBy(-seekStepSec);

      return;
    }
    if (event.key === `Home`) {
      event.preventDefault();
      const video = videoRef.current;
      if (video !== null) {
        video.currentTime = 0;
        syncFromMedia();
      }

      return;
    }
    if (event.key === `End`) {
      event.preventDefault();
      const video = videoRef.current;
      if (video !== null) {
        video.currentTime = duration;
        syncFromMedia();
      }
    }
  };

  const onError = () => {
    setFailed(true);
  };

  const toggleFullscreen = () => {
    const video = videoRef.current;
    if (video === null) {
      return;
    }
    if (document.fullscreenElement !== null) {
      void document.exitFullscreen().catch(() => undefined);

      return;
    }
    if (typeof video.requestFullscreen === `function`) {
      void video.requestFullscreen().catch(() => undefined);
    }
  };

  useEffect(() => {
    setFailed(false);
    setPlaying(false);
    setCurrent(0);
    setDuration(Number.NaN);
  }, [src]);

  useEffect(() => {
    const onFullscreen = () => {
      setFullscreen(document.fullscreenElement !== null);
    };
    document.addEventListener(`fullscreenchange`, onFullscreen);

    return () => {
      document.removeEventListener(`fullscreenchange`, onFullscreen);
    };
  }, []);

  return {
    canFullscreen,
    canSeek,
    failed,
    fullscreen,
    muted,
    onError,
    onMedia: syncFromMedia,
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
    trackValue: canSeek ? Math.round(progress * percentMax) : 0,
    videoRef,
  };
};
