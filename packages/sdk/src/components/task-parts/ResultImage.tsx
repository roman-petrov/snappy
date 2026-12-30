import { tUi } from "../../Locales";
import { PaperImage } from "../PaperImage";
import { imageDownload } from "../TaskViews.helpers";
import styles from "../TaskViews.module.scss";

const imageKeyLength = 64;

export const ResultImage = ({ title, url }: { title: string; url: string }) => (
  <>
    <div className={styles.imageWrap}>
      <PaperImage cn={styles.detailImage} key={url.slice(-imageKeyLength)} title={title} url={url} />
    </div>
    <span className={styles.artifactActions}>
      <a className={styles.action} {...imageDownload(title, url)}>
        {tUi(`download`)}
      </a>
    </span>
  </>
);
