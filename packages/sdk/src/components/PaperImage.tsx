import { Tap } from "@snappy/ui";
import { ChevronLeft, ChevronRight, Expand, Minus, Plus, X } from "lucide-react";

import { tUi } from "../Locales";
import { usePaperImage } from "./PaperImage.state";
import { imageDownload, safeMediaUrl } from "./TaskViews.helpers";
import styles from "./TaskViews.module.scss";

const percent = 100;

export type PaperImageProps = {
  cn?: string;
  compact?: boolean;
  gallery?: readonly { id: string; title: string; url: string }[];
  imageId?: string;
  title: string;
  url: string;
};

export const PaperImage = ({ cn, compact, gallery, imageId, title, url }: PaperImageProps) => {
  const {
    attempt,
    change,
    dialog,
    failed,
    frame,
    index,
    loadError,
    maxScale,
    open,
    pan,
    panEnd,
    panStart,
    retry,
    scale,
    sequence,
    setFailed,
    setLoadError,
    setOpen,
    setScale,
    show,
    viewport,
    zoomKey,
  } = usePaperImage(gallery, imageId);

  const visibleTitle = frame?.title ?? title;
  const src = safeMediaUrl(frame?.url ?? url);
  if (src === undefined) {
    return <span className={styles.fallback}>{tUi(`formatUnavailable`)}</span>;
  }

  return (
    <>
      <button
        aria-haspopup="dialog"
        aria-label={failed ? tUi(`retryLoadPrefix`) + title : tUi(`openPhotoPrefix`) + title}
        className={compact === true ? styles.expand : styles.photo}
        onClick={show}
        type="button"
      >
        {compact === true ? (
          <Expand aria-hidden size={18} />
        ) : failed ? (
          tUi(`retryLoad`)
        ) : (
          <img alt={title} className={cn} key={attempt} onError={() => setFailed(true)} src={src} />
        )}
      </button>
      <dialog
        aria-label={visibleTitle}
        className={styles.viewer}
        onClose={() => setOpen(false)}
        onKeyDown={zoomKey}
        ref={dialog}
      >
        <div>
          <Tap ariaLabel={tUi(`zoomOut`)} disabled={scale === 1} onClick={() => setScale(scale - 1)}>
            <Minus />
          </Tap>
          <Tap ariaLabel={tUi(`resetZoom`)} disabled={scale === 1} onClick={() => setScale(1)}>
            {scale * percent}%
          </Tap>
          <Tap ariaLabel={tUi(`zoomIn`)} disabled={scale === maxScale} onClick={() => setScale(scale + 1)}>
            <Plus />
          </Tap>
          <a {...imageDownload(visibleTitle, src)}>{tUi(`download`)}</a>
          <Tap ariaLabel={tUi(`closePhoto`)} onClick={() => dialog.current?.close()}>
            <X />
          </Tap>
        </div>
        {open ? (
          <section
            data-gallery={(sequence && scale === 1) || undefined}
            data-zoomed={scale > 1 || undefined}
            onPointerDown={panStart}
            onPointerMove={pan}
            onPointerUp={panEnd}
            ref={viewport}
          >
            {loadError ? (
              <Tap cn={styles.retryPhoto} onClick={retry}>
                {tUi(`retryLoad`)}
              </Tap>
            ) : (
              <img
                alt={visibleTitle}
                draggable={false}
                key={src + attempt}
                onError={() => setLoadError(true)}
                src={src}
                style={{ height: `${scale * percent}%`, width: `${scale * percent}%` }}
              />
            )}
          </section>
        ) : undefined}
        {sequence && gallery !== undefined ? (
          <footer>
            <Tap ariaLabel={tUi(`previousPhoto`)} disabled={index === 0} onClick={() => change(-1)}>
              <ChevronLeft />
            </Tap>
            <output aria-live="polite">
              <span>{visibleTitle}</span>
              {index + 1} / {gallery.length}
            </output>
            <Tap ariaLabel={tUi(`nextPhoto`)} disabled={index === gallery.length - 1} onClick={() => change(1)}>
              <ChevronRight />
            </Tap>
          </footer>
        ) : undefined}
      </dialog>
    </>
  );
};
