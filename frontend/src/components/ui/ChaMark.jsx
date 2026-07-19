// The Chassets mark — the app icon's "C hugging a heart" artwork as an inline
// icon (same paths as public/icon.svg, minus the tile).
export default function ChaMark({ className = '' }) {
  return (
    <svg viewBox="50 50 380 380" className={className} aria-hidden="true">
      <circle cx="123" cy="115" r="48" fill="#1a151f" />
      <circle cx="114" cy="106" r="48" fill="#f7cf54" stroke="#1a151f" strokeWidth="10" />
      <circle cx="114" cy="106" r="33" fill="none" stroke="#1a151f" strokeWidth="5" />
      <path
        d="M103 128 L103 84 L115 84 A12 12 0 0 1 115 108 L103 108"
        fill="none"
        stroke="#1a151f"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M92 90 H134 M92 98 H134"
        fill="none"
        stroke="#1a151f"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M373.4 372.7 A152 152 0 1 1 373.4 177.3 L319.8 222.3 A82 82 0 1 0 319.8 327.7 Z"
        fill="#1a151f"
      />
      <path
        d="M360.4 359.7 A152 152 0 1 1 360.4 164.3 L306.8 209.3 A82 82 0 1 0 306.8 314.7 Z"
        fill="#fffdf8"
        stroke="#1a151f"
        strokeWidth="14"
        strokeLinejoin="round"
      />
      <path
        d="M383 301 C357 281 349 263 349 249 C349 235 359 225 371 225 C377 225 383 230 383 237 C383 230 389 225 395 225 C407 225 417 235 417 249 C417 263 409 281 383 301 Z"
        fill="#1a151f"
      />
      <path
        d="M374 292 C348 272 340 254 340 240 C340 226 350 216 362 216 C368 216 374 221 374 228 C374 221 380 216 386 216 C398 216 408 226 408 240 C408 254 400 272 374 292 Z"
        fill="#ec5a8d"
        stroke="#1a151f"
        strokeWidth="10"
        strokeLinejoin="round"
      />
    </svg>
  );
}
