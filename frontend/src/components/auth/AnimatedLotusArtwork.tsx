import React from 'react';

interface FireflySpec {
  id: number;
  cx: number;
  cy: number;
  r: number;
  color: string;
  dur: string;
  delay: string;
}

const FIREFLIES: FireflySpec[] = [
  { id: 1, cx: 88, cy: 190, r: 2.8, color: '#FACC15', dur: '6.8s', delay: '0s' },
  { id: 2, cx: 145, cy: 135, r: 2.2, color: '#C4B5FD', dur: '7.4s', delay: '-2.1s' },
  { id: 3, cx: 215, cy: 112, r: 3.1, color: '#FBCFE8', dur: '8.2s', delay: '-1.3s' },
  { id: 4, cx: 332, cy: 148, r: 2.6, color: '#FDE68A', dur: '6.5s', delay: '-3.4s' },
  { id: 5, cx: 398, cy: 206, r: 2.4, color: '#DDD6FE', dur: '7.9s', delay: '-0.8s' },
  { id: 6, cx: 118, cy: 310, r: 2.1, color: '#FEF08A', dur: '6.2s', delay: '-4.2s' },
  { id: 7, cx: 368, cy: 325, r: 2.9, color: '#F9A8D4', dur: '7.6s', delay: '-2.8s' },
  { id: 8, cx: 262, cy: 186, r: 1.9, color: '#FEF9C3', dur: '5.8s', delay: '-1.9s' },
  { id: 9, cx: 178, cy: 265, r: 2.5, color: '#C4B5FD', dur: '8.5s', delay: '-5.0s' },
  { id: 10, cx: 315, cy: 258, r: 2.2, color: '#FACC15', dur: '6.9s', delay: '-0.5s' },
  { id: 11, cx: 74, cy: 425, r: 2.0, color: '#A78BFA', dur: '7.1s', delay: '-3.1s' },
  { id: 12, cx: 416, cy: 410, r: 2.5, color: '#FBCFE8', dur: '8.0s', delay: '-1.6s' },
];

export const AnimatedLotusArtwork: React.FC = () => {
  return (
    <aside
      aria-label="Khung cảnh đầm sen phát sáng nghệ thuật LotusShop"
      className="relative hidden h-screen w-full select-none overflow-hidden lg:sticky lg:top-0 lg:flex lg:w-[40%]"
      style={{
        background:
          'linear-gradient(180deg, #0D0721 0%, #1B0F47 36%, #2C156B 66%, #130830 100%)',
      }}
    >
      {/* Ambient Violet, Lotus Rose & Warm Gold Glow Layers */}
      <div
        className="lotus-aura-pulse pointer-events-none absolute left-1/2 top-[44%] h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(244, 114, 182, 0.30) 0%, rgba(124, 58, 237, 0.28) 46%, transparent 72%)',
        }}
      />
      <div
        className="pointer-events-none absolute -right-24 top-12 h-72 w-72 rounded-full opacity-50 blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgba(139, 92, 246, 0.38) 0%, transparent 70%)',
        }}
      />
      <div
        className="pointer-events-none absolute -left-20 bottom-16 h-80 w-80 rounded-full opacity-40 blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgba(250, 204, 21, 0.22) 0%, transparent 72%)',
        }}
      />

      {/* Full-bleed Luminous Animated Lotus Pond SVG */}
      <svg
        viewBox="0 0 480 760"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full"
        role="img"
        aria-label="Hoa sen phát sáng chuyển động trên mặt nước"
      >
        <defs>
          {/* Sky & Warm Golden Moon Glow */}
          <radialGradient id="moonHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FEF9C3" stopOpacity="0.95" />
            <stop offset="32%" stopColor="#FACC15" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#FACC15" stopOpacity="0" />
          </radialGradient>

          {/* Deep Indigo-Violet Pond Surface Reflection */}
          <linearGradient id="waterPlane" x1="240" y1="470" x2="240" y2="760" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#26135E" stopOpacity="0.86" />
            <stop offset="48%" stopColor="#160B3A" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#090418" stopOpacity="1" />
          </linearGradient>

          <radialGradient id="waterGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F9A8D4" stopOpacity="0.46" />
            <stop offset="45%" stopColor="#8B5CF6" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#160B3A" stopOpacity="0" />
          </radialGradient>

          {/* Luminous Lavender-Rose Lotus Petals */}
          <linearGradient id="luminousCenter" x1="240" y1="226" x2="240" y2="472" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFF7FB" />
            <stop offset="36%" stopColor="#F5D0FE" />
            <stop offset="74%" stopColor="#F472B6" />
            <stop offset="100%" stopColor="#7E22CE" />
          </linearGradient>

          <linearGradient id="luminousInnerL" x1="175" y1="260" x2="242" y2="468" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDF2F8" />
            <stop offset="45%" stopColor="#E879F9" />
            <stop offset="100%" stopColor="#6D28D9" />
          </linearGradient>

          <linearGradient id="luminousInnerR" x1="305" y1="260" x2="238" y2="468" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDF2F8" />
            <stop offset="45%" stopColor="#E879F9" />
            <stop offset="100%" stopColor="#6D28D9" />
          </linearGradient>

          <linearGradient id="luminousOuterL" x1="108" y1="330" x2="240" y2="475" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FBCFE8" />
            <stop offset="50%" stopColor="#C084FC" />
            <stop offset="100%" stopColor="#4C1D95" />
          </linearGradient>

          <linearGradient id="luminousOuterR" x1="372" y1="330" x2="240" y2="475" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FBCFE8" />
            <stop offset="50%" stopColor="#C084FC" />
            <stop offset="100%" stopColor="#4C1D95" />
          </linearGradient>

          {/* Nocturnal Violet-Indigo Lily Pads */}
          <linearGradient id="padVioletL" x1="30" y1="485" x2="205" y2="575" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.88" />
            <stop offset="55%" stopColor="#4C1D95" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#2E1065" />
          </linearGradient>

          <linearGradient id="padVioletR" x1="285" y1="490" x2="455" y2="585" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.86" />
            <stop offset="55%" stopColor="#5B21B6" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#2E1065" />
          </linearGradient>

          <radialGradient id="stamenGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="1" />
            <stop offset="50%" stopColor="#FACC15" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>

          <filter id="softBloom" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="7" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Distant Stars in Deep Indigo Sky */}
        <circle cx="92" cy="78" r="1.4" fill="#DDD6FE" fillOpacity="0.78" />
        <circle cx="192" cy="54" r="1.1" fill="#FDE68A" fillOpacity="0.7" />
        <circle cx="384" cy="86" r="1.5" fill="#FBCFE8" fillOpacity="0.78" />
        <circle cx="426" cy="142" r="1.2" fill="#C4B5FD" fillOpacity="0.68" />
        <circle cx="56" cy="148" r="1.2" fill="#FEF08A" fillOpacity="0.6" />

        {/* Serene Glowing Moon Orb */}
        <circle cx="348" cy="138" r="44" fill="url(#moonHalo)" />
        <circle cx="348" cy="138" r="8.5" fill="#FEF9C3" />

        {/* Tranquil Pond Water Plane */}
        <rect x="0" y="486" width="480" height="274" fill="url(#waterPlane)" />
        <ellipse cx="240" cy="520" rx="185" ry="52" fill="url(#waterGlow)" />

        {/* Staggered Expanding Concentric Water Ripples */}
        <ellipse
          cx="240"
          cy="526"
          rx="140"
          ry="24"
          stroke="#C4B5FD"
          strokeOpacity="0.48"
          strokeWidth="1.6"
          className="lotus-ripple"
          style={{ animationDelay: '0s' }}
        />
        <ellipse
          cx="240"
          cy="526"
          rx="140"
          ry="24"
          stroke="#F9A8D4"
          strokeOpacity="0.42"
          strokeWidth="1.4"
          className="lotus-ripple"
          style={{ animationDelay: '-1.8s' }}
        />
        <ellipse
          cx="240"
          cy="526"
          rx="140"
          ry="24"
          stroke="#DDD6FE"
          strokeOpacity="0.34"
          strokeWidth="1.2"
          className="lotus-ripple"
          style={{ animationDelay: '-3.6s' }}
        />

        {/* Subtle Water Reflection Silhouette below Lotus */}
        <ellipse cx="240" cy="566" rx="88" ry="20" fill="#F472B6" fillOpacity="0.18" />
        <ellipse cx="240" cy="596" rx="58" ry="11" fill="#A78BFA" fillOpacity="0.16" />
        <ellipse cx="240" cy="624" rx="34" ry="6" fill="#FACC15" fillOpacity="0.14" />

        {/* Floating Lily Pads (gently bobbing) */}
        <g className="lotus-bob-soft" style={{ animationDelay: '-1.2s' }}>
          <path
            d="M28 534C28 504 72 486 122 492C162 496 196 518 194 544C191 568 152 580 108 578C60 576 28 560 28 534Z"
            fill="url(#padVioletL)"
          />
          <path
            d="M46 534C82 526 132 528 172 542"
            stroke="#DDD6FE"
            strokeOpacity="0.45"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle cx="96" cy="524" r="3.6" fill="#F5F3FF" fillOpacity="0.9" />
        </g>

        <g className="lotus-bob-soft" style={{ animationDelay: '-3.4s' }}>
          <path
            d="M286 544C284 518 320 496 364 492C412 488 456 508 456 536C456 562 420 580 370 580C322 580 288 566 286 544Z"
            fill="url(#padVioletR)"
          />
          <path
            d="M306 542C344 528 394 526 434 534"
            stroke="#DDD6FE"
            strokeOpacity="0.45"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle cx="386" cy="524" r="3.2" fill="#F5F3FF" fillOpacity="0.88" />
        </g>

        {/* Small Foreground Floating Pads */}
        <g className="lotus-bob-soft" style={{ animationDelay: '-2.2s' }}>
          <ellipse cx="118" cy="648" rx="64" ry="18" fill="#3B0764" fillOpacity="0.85" />
          <ellipse cx="384" cy="666" rx="54" ry="15" fill="#2E1065" fillOpacity="0.82" />
        </g>

        {/* Secondary Glowing Lotus Bud (Left Background) */}
        <g className="lotus-bob-soft" style={{ animationDelay: '-2.6s' }}>
          <path d="M98 446V512" stroke="#8B5CF6" strokeOpacity="0.6" strokeWidth="3" strokeLinecap="round" />
          <path
            d="M98 402C112 418 116 436 112 452C107 458 102 462 98 464C94 462 89 458 84 452C80 436 84 418 98 402Z"
            fill="url(#luminousCenter)"
            fillOpacity="0.86"
          />
        </g>

        {/* ==================== HERO BREATHING LUMINOUS LOTUS BLOSSOM ==================== */}
        <g className="lotus-breathe">
          {/* Glowing Golden Core Aura */}
          <circle cx="240" cy="378" r="56" fill="url(#stamenGlow)" filter="url(#softBloom)" />

          {/* Far-Left & Far-Right Spreading Petals */}
          <path
            d="M84 410C126 394 180 416 226 482C164 492 108 468 84 410Z"
            fill="url(#luminousOuterL)"
            className="lotus-petal-left"
          />
          <path
            d="M396 410C354 394 300 416 254 482C316 492 372 468 396 410Z"
            fill="url(#luminousOuterR)"
            className="lotus-petal-right"
          />

          {/* Mid-Layer Open Petals */}
          <path
            d="M114 334C164 342 208 390 232 482C176 476 126 422 114 334Z"
            fill="url(#luminousInnerL)"
            className="lotus-petal-left"
            style={{ animationDelay: '-0.6s' }}
          />
          <path
            d="M366 334C316 342 272 390 248 482C304 476 354 422 366 334Z"
            fill="url(#luminousInnerR)"
            className="lotus-petal-right"
            style={{ animationDelay: '-0.6s' }}
          />

          {/* Inner Upright Petals */}
          <path
            d="M168 274C204 306 228 370 236 480C194 452 164 374 168 274Z"
            fill="url(#luminousInnerL)"
            className="lotus-petal-left"
            style={{ animationDelay: '-1.1s' }}
          />
          <path
            d="M312 274C276 306 252 370 244 480C286 452 316 374 312 274Z"
            fill="url(#luminousInnerR)"
            className="lotus-petal-right"
            style={{ animationDelay: '-1.1s' }}
          />

          {/* Crown Center Luminous Petal */}
          <path
            d="M240 230C270 282 282 344 274 406C267 442 252 468 240 482C228 468 213 442 206 406C198 344 210 282 240 230Z"
            fill="url(#luminousCenter)"
            filter="url(#softBloom)"
          />
          {/* Delicate Luminous Center Vein */}
          <path
            d="M240 264V442"
            stroke="#FFFFFF"
            strokeOpacity="0.74"
            strokeWidth="2.2"
            strokeLinecap="round"
          />

          {/* Violet Sepal Cup */}
          <path
            d="M196 476C216 492 264 492 284 476C272 498 208 498 196 476Z"
            fill="#7C3AED"
          />
        </g>

        {/* Drifting Bioluminescent Fireflies / Golden & Lavender Light Spores */}
        {FIREFLIES.map((f) => (
          <g
            key={f.id}
            className="lotus-firefly"
            style={
              {
                '--ff-dur': f.dur,
                '--ff-delay': f.delay,
              } as React.CSSProperties
            }
          >
            <circle cx={f.cx} cy={f.cy} r={f.r * 3.2} fill={f.color} fillOpacity="0.22" />
            <circle cx={f.cx} cy={f.cy} r={f.r} fill={f.color} fillOpacity="0.95" />
          </g>
        ))}
      </svg>
    </aside>
  );
};
