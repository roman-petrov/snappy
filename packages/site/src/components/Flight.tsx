const palettes = {
  day: {
    cloud: `#fff9ec`,
    hill: `#497bc9`,
    lake: `#82dbdd`,
    ridge: `#92bcfd`,
    shore: `#143c81`,
    sky: `#395bd8`,
    sun: `#ff9471`,
  },
  dusk: {
    cloud: `#ffd8ba`,
    hill: `#873c69`,
    lake: `#ffb675`,
    ridge: `#cb5563`,
    shore: `#382f60`,
    sky: `#fa775b`,
    sun: `#ffe094`,
  },
  night: {
    cloud: `#58589d`,
    hill: `#363579`,
    lake: `#546cc1`,
    ridge: `#5353af`,
    shore: `#181c46`,
    sky: `#161950`,
    sun: `#fff6c5`,
  },
} as const;

export type FlightProps = { scene: FlightScene };

type FlightScene = keyof typeof palettes;

export const Flight = ({ scene }: FlightProps) => (
  <svg aria-hidden="true" fill="none" height="400" viewBox="0 0 600 400" width="600">
    <defs>
      <filter height="260%" id="paperDepth" width="200%" x="-50%" y="-60%">
        <feDropShadow dx="0" dy="6" floodColor="#091944" floodOpacity=".28" stdDeviation="6" />
      </filter>
      <filter id="paperFiber">
        <feTurbulence baseFrequency=".64" numOctaves="3" seed="4" type="fractalNoise" />
      </filter>
      <path d="M0 40Q-2 20 23 20C32 -8 78 -6 85 22Q111 17 116 40Z" id="cloud" />
    </defs>
    <path d="M0 0h600v400H0z" fill={palettes[scene].sky} />
    <g filter="url(#paperDepth)">
      <circle cx="460" cy="111" fill={palettes[scene].sun} r="76" />
      {scene === `night` ? <circle cx="430" cy="85" fill={palettes[scene].sky} r="68" /> : undefined}
      <g fill={palettes[scene].cloud}>
        <use href="#cloud" transform="translate(-8 40) scale(1.14)" />
        <use href="#cloud" transform="translate(466 155) scale(1.4)" />
        <use href="#cloud" transform="translate(172 28) scale(.5)" />
      </g>
      <path
        d="M0 217L89 150 178 237 240 187 320 256 415 177 500 244 570 189 600 204V400H0Z"
        fill={palettes[scene].ridge}
      />
      <path
        d="M50 180L89 150 123 183 95 170 80 181 81 168ZM375 210L415 177 450 205 424 196 410 207 410 191Z"
        fill="#fff7df"
      />
      <path d="M0 258Q92 191 213 281T475 266Q540 221 600 242V400H0Z" fill={palettes[scene].hill} />
      <path d="M0 302H600V400H0Z" fill={palettes[scene].lake} />
      <path d="M373 315h125m-167 15h89m-23 22h79m-274-30h45m19 20h46" opacity=".66" stroke="#fff9e3" strokeWidth="3" />
      <path d="M0 262Q92 240 225 354L363 400H0ZM600 279L396 400H600Z" fill={palettes[scene].shore} />
      <path
        d="M-4 309C112 331 166 200 109 226C51 254 159 307 261 198"
        stroke="#fff"
        strokeDasharray="7 9"
        strokeLinecap="round"
        strokeWidth="2.8"
      />
    </g>
    <g fill="#fffce6">
      <path d="M283 27q1 15 14 16-13 0-14 16-1-16-14-16 13-1 14-16M531 216q1 11 10 12-9 0-10 12-1-12-10-12 9-1 10-12M137 114q1 11 10 12-9 0-10 12-1-12-10-12 9-1 10-12" />
    </g>
    <g filter="url(#paperDepth)">
      <path d="M145 136L465 71 238 189Z" fill="#fff09c" />
      <path d="M238 189L465 71 252 256Z" fill="#ee8a13" />
      <path d="M252 256L278 202 465 71Z" fill="#b85112" />
      <path d="M268 197L465 71 347 269Z" fill="#ffcd33" />
      <path d="M145 136L465 71 268 197" stroke="#fff5bb" strokeWidth="2" />
    </g>
    <path
      d="M0 0h600v400H0z"
      fill="#fff"
      filter="url(#paperFiber)"
      opacity=".21"
      style={{ mixBlendMode: `soft-light` }}
    />
  </svg>
);
