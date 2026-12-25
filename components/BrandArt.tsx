interface ShuttleMarkProps {
  size?: number;
  className?: string;
}

export function ShuttleMark({ size = 20, className }: ShuttleMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path
        d="M5.1 10.2C7.6 5.5 12.6 3 17.4 2.9c3.8-.1 6.8 1.2 8.7 3.5L16.6 22.9C12.6 20.9 8.5 17.4 5.1 10.2Z"
        fill="currentColor"
      />
      <path
        d="m10.6 8.3 8.1 12.1M15.1 5.5l7 11.4M20.1 4.9l5.8 9.4"
        stroke="var(--shuttle-ink, #e7f36a)"
        strokeWidth="1.25"
        strokeLinecap="round"
        opacity=".72"
      />
      <path
        d="M16.8 21.3c.7 2 2.3 4 5 4.6"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="20.2" cy="24.7" r="5.1" fill="currentColor" />
      <path
        d="M17.2 23.6c1.4 1.7 4.6 2.1 6.8.8"
        stroke="var(--shuttle-ink, #e7f36a)"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity=".58"
      />
    </svg>
  );
}

export function CourtFlight() {
  return (
    <svg
      viewBox="0 0 680 256"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className="court-flight"
    >
      <defs>
        <radialGradient id="court-halo" cx="0" cy="0" r="1">
          <stop offset="0" stopColor="#1b6952" stopOpacity=".52" />
          <stop offset="1" stopColor="#104337" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="court-floor" x1="95" y1="85" x2="590" y2="252">
          <stop offset="0" stopColor="#155342" stopOpacity=".78" />
          <stop offset="1" stopColor="#0a2f26" stopOpacity=".18" />
        </linearGradient>
      </defs>

      <ellipse cx="360" cy="154" rx="315" ry="112" fill="url(#court-halo)" />
      <path
        d="M34 240 177 87h357l112 153Z"
        fill="url(#court-floor)"
        stroke="#c9e5d7"
        strokeOpacity=".34"
        strokeWidth="1.25"
      />
      <path
        d="M69 240 199 111h309l79 129Z"
        stroke="#c9e5d7"
        strokeOpacity=".22"
        strokeWidth="1"
      />
      <path
        d="M114 240 225 127h237l62 113Z"
        stroke="#c9e5d7"
        strokeOpacity=".24"
        strokeWidth="1"
      />
      <path
        d="M337 87v153M185 168h342"
        stroke="#c9e5d7"
        strokeOpacity=".21"
        strokeWidth="1"
      />
      <path
        d="M170 136h356"
        stroke="#061c17"
        strokeWidth="5"
        strokeOpacity=".84"
      />
      <path
        d="M172 132h352"
        stroke="#e7f36a"
        strokeWidth="1.5"
        strokeOpacity=".55"
      />

      <path
        d="M38 211C110 201 164 130 286 91"
        stroke="#e7f36a"
        strokeOpacity=".3"
        strokeWidth="1.4"
        strokeDasharray="2 11"
        strokeLinecap="round"
      />
      <path
        d="M285 91c30-10 61-11 94-5"
        stroke="#e7f36a"
        strokeOpacity=".68"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="38" cy="211" r="3.5" fill="#e7f36a" />
      <circle
        cx="38"
        cy="211"
        r="9"
        stroke="#e7f36a"
        strokeOpacity=".26"
        strokeWidth="1"
      />
      <path
        d="m370 82 11 4-9 7"
        stroke="#e7f36a"
        strokeOpacity=".68"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <g transform="translate(418 76) rotate(24)">
        <g className="flight-shuttle">
        <path
          d="M0 0C-25-29-66-45-106-41-92-16-80 4-65 22-43 15-20 8 0 0Z"
          fill="#f7f3e7"
        />
        <path
          d="M-5-3-94-29M-4 1-89-11M-3 4-79 8M-1 7-64 19"
          stroke="#0c352b"
          strokeWidth="1.25"
          strokeLinecap="round"
          opacity=".42"
        />
        <path
          d="M-20-11c5 10 15 20 29 20"
          stroke="#0b2821"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        <path
          d="M-17-11c4 9 13 18 25 18"
          stroke="#e7f36a"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="5" cy="4" r="12.5" fill="#e7f36a" />
        <path
          d="M-4 11c6 4 14 3 19-2"
          stroke="#8a9a24"
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity=".7"
        />
        <path
          d="M17 2c7-4 15-4 21 0"
          stroke="#e7f36a"
          strokeOpacity=".34"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        </g>
      </g>
    </svg>
  );
}
