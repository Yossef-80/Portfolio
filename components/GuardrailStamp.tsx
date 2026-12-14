// -----------------------------------------------------------
// ختم الـGuardrail — أحمر عملاق، بينزل بصوت ورجّة
// الحركة نفسها بتعملها GSAP في Portfolio.tsx
// -----------------------------------------------------------

export default function GuardrailStamp({ size = 380 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className="stamp"
      role="img"
      aria-label="Guardrail stamp: caught"
    >
      <defs>
        <path id="stampArcTop" d="M100,100 m-74,0 a74,74 0 1,1 148,0" fill="none" />
        <path id="stampArcBottom" d="M100,100 m74,0 a74,74 0 1,1 -148,0" fill="none" />
        <filter id="stampRough">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="2.4" />
        </filter>
      </defs>

      <g filter="url(#stampRough)" opacity="0.94">
        <circle cx="100" cy="100" r="92" fill="none" stroke="#ff2e2e" strokeWidth="7" />
        <circle cx="100" cy="100" r="78" fill="none" stroke="#ff2e2e" strokeWidth="2.5" />

        <text fill="#ff2e2e" fontSize="15" fontWeight="800" letterSpacing="4.5">
          <textPath href="#stampArcTop" startOffset="50%" textAnchor="middle">
            GUARDRAIL · REAL DATA ONLY
          </textPath>
        </text>
        <text fill="#ff2e2e" fontSize="13" fontWeight="700" letterSpacing="6">
          <textPath href="#stampArcBottom" startOffset="50%" textAnchor="middle">
            NO FAKES · NO FAKES
          </textPath>
        </text>

        <rect x="34" y="78" width="132" height="44" rx="6" fill="#ff2e2e" />
        <text
          x="100"
          y="109"
          textAnchor="middle"
          fill="#0a0a0a"
          fontSize="30"
          fontWeight="900"
          letterSpacing="2"
        >
          CAUGHT
        </text>
        <text
          x="100"
          y="140"
          textAnchor="middle"
          fill="#ff2e2e"
          fontSize="11"
          fontWeight="700"
          letterSpacing="3"
        >
          INSPECTOR ON DUTY
        </text>
      </g>
    </svg>
  );
}
