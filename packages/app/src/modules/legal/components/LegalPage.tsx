import { LegalArticle, type LegalArticleProps, LegalTitle, Logo, Page } from "@snappy/ui";

import styles from "./LegalPage.module.scss";

export type LegalPageProps = Pick<LegalArticleProps, `variant`>;

export const LegalPage = ({ variant }: LegalPageProps) => (
  <Page back title={<Logo />}>
    <main className={styles.document}>
      <LegalTitle variant={variant} />
      <LegalArticle variant={variant} />
    </main>
  </Page>
);
