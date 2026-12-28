/* eslint-disable @typescript-eslint/naming-convention */
import DOMPurify from "dompurify";

const dangerously = (html: string) => ({ dangerouslySetInnerHTML: { __html: html } });
const sanitize = (html: string) => DOMPurify.sanitize(html);
const text = (html: string) => dangerously(sanitize(html));
const trusted = dangerously;

export const Html = { sanitize, text, trusted };
