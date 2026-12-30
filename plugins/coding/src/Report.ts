import { tUi } from "./Locales";

type CodingReviewState = `notes` | `pass` | `skipped` | `unverified`;

export const parseReview = (
  raw: string,
  files: readonly string[],
): { review: string; reviewState: CodingReviewState } => {
  if (files.length === 0) {
    return { review: ``, reviewState: `skipped` };
  }
  const text = raw.trim();
  if (text === ``) {
    return { review: ``, reviewState: `unverified` };
  }
  const [first, ...rest] = text.split(/\r?\n/u);
  const verdict = first?.trim() ?? ``;
  const body = rest.join(`\n`).trim();
  if (/^вердикт:\s*принято$/iu.test(verdict)) {
    return body === `` ? { review: ``, reviewState: `unverified` } : { review: body, reviewState: `pass` };
  }
  if (/^вердикт:\s*замечания$/iu.test(verdict)) {
    return { review: body === `` ? text : body, reviewState: `notes` };
  }

  return { review: text, reviewState: `notes` };
};

export const codingResult = ({
  answer,
  checks,
  files,
  review,
}: {
  answer: string;
  checks?: string;
  files: readonly string[];
  review: string;
}) => {
  const { review: reviewText, reviewState } = parseReview(review, files);

  const notice =
    reviewState === `pass`
      ? `Ревью: принято.`
      : reviewState === `notes`
        ? `Ревью готово.`
        : reviewState === `skipped`
          ? `Изменения не вносились.`
          : `Изменения не проверены.`;

  const data =
    checks === undefined || checks === ``
      ? { files: [...files], review: reviewText, reviewStatus: reviewState }
      : { checks, files: [...files], review: reviewText, reviewStatus: reviewState };

  return {
    artifact: {
      kind: `review`,
      metadata: { files: [...files], status: reviewState },
      text: reviewText,
      title: `Ревью`,
    },
    notice,
    view: { data, kind: `report`, text: answer.trim(), title: tUi(`done`) },
  };
};
