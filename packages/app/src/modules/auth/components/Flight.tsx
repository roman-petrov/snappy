import styles from "./AuthForm.module.scss";

export const Flight = () => (
  <svg aria-hidden className={styles.introArt} fill="none" preserveAspectRatio="xMidYMin slice" viewBox="0 0 640 482">
    <circle cx="469" cy="229" fill="#f19076" r="170" />
    <path d="M-26 278Q94 267 166 312T385 349T683 220V515H-26Z" fill="#8f9bdf" />
    <path d="M-24 320Q74 376 239 359T517 315T686 355V517H-24Z" fill="#444f9a" />
    <path d="M-37 323Q132 472 446 379T673 340V506H-37Z" fill="#c3d2e0" />
    <path d="M-16 416Q158 358 318 425T688 387V492H-16Z" fill="#faf8f4" />
    <path d="M-10 466Q98 379 345 453T663 391V510H-10Z" fill="#dddafa" />
    <path
      d="M-20 174C70 202 173 225 148 286C123 349 34 289 93 248C128 224 181 254 271 182"
      stroke="#fff9ef"
      strokeDasharray="7 10"
      strokeLinecap="round"
      strokeWidth="2"
    />
    <g fill="#fff9ef">
      <path d="M135 47v44m-22-22h44M119 53l32 32m-32 0 32-32" stroke="#fff9ef" strokeWidth="2" />
      <path d="m540 13 4 16 16 4-16 4-4 16-4-16-16-4 16-4zM86 125l3 11 11 3-11 3-3 11-3-11-11-3 11-3z" />
      <circle cx="405" cy="28" r="3" />
      <circle cx="569" cy="287" r="3" />
    </g>
    <g className={styles.plane}>
      <path d="M173 155 543 71 352 279 320 197Z" fill="#142c9233" transform="translate(1 14)" />
      <path d="M155 141 553 55 287 178Z" fill="#fffefa" />
      <path d="M287 178 553 55 320 211 278 250Z" fill="#758fae" />
      <path d="M278 250 353 228 319 195Z" fill="#b4c9e7" />
      <path d="M319 195 553 55 391 281Z" fill="#dee8f6" />
      <path d="M155 141 553 55 319 195" stroke="#fffefa" strokeLinejoin="round" strokeWidth="2" />
    </g>
  </svg>
);
