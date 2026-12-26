import React from 'react';

export const WoodenButton: React.FC<{
  size?: number;
  color?: string;
  threadColor?: string;
  className?: string;
}> = ({ size = 20, color = '#9B6B43', threadColor = '#F5EFE3', className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={`shrink-0 drop-shadow-[0_2px_2px_rgba(43,35,29,0.28)] ${className}`}
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="10.5" fill={color} />
    <circle cx="12" cy="12" r="8.2" stroke="rgba(43,35,29,0.26)" strokeWidth="1.2" fill="none" />
    <ellipse cx="9.2" cy="7.2" rx="4.2" ry="1.8" fill="rgba(255,255,255,0.2)" transform="rotate(-25 9.2 7.2)" />
    <circle cx="9.5" cy="9.5" r="1.4" fill="#3A281A" />
    <circle cx="14.5" cy="9.5" r="1.4" fill="#3A281A" />
    <circle cx="9.5" cy="14.5" r="1.4" fill="#3A281A" />
    <circle cx="14.5" cy="14.5" r="1.4" fill="#3A281A" />
    <path
      d="M9.5 9.5L14.5 14.5M14.5 9.5L9.5 14.5"
      stroke={threadColor}
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

export const FeltStar: React.FC<{
  size?: number;
  color?: string;
  stitch?: string;
  className?: string;
}> = ({ size = 22, color = '#E5A931', stitch = '#FFF4CE', className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    className={`shrink-0 drop-shadow-[0_3px_2px_rgba(43,35,29,0.22)] ${className}`}
    aria-hidden="true"
  >
    <path
      d="M16 3l3.6 7.9 8.6.9-6.4 5.8 1.8 8.4L16 21.8 8.4 26l1.8-8.4-6.4-5.8 8.6-.9L16 3z"
      fill={color}
      stroke={color}
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <path
      d="M16 7.2l2.3 5 5.4.6-4 3.6 1.1 5.3L16 19l-4.8 2.7 1.1-5.3-4-3.6 5.4-.6L16 7.2z"
      stroke={stitch}
      strokeWidth="1.15"
      strokeDasharray="2.4 2.4"
      strokeLinecap="round"
      fill="none"
    />
  </svg>
);

export const BuntingGarland: React.FC<{ className?: string }> = ({ className = '' }) => {
  const colors = ['#D25A43', '#E5A931', '#24646B', '#5B7E62', '#E5A931', '#D25A43', '#3F6A8A', '#E5A931'];
  return (
    <div className={`w-full overflow-hidden pointer-events-none select-none ${className}`} aria-hidden="true">
      <svg viewBox="0 0 800 54" className="w-full h-10 md:h-12" preserveAspectRatio="none">
        <path
          d="M0 10 Q200 28 400 10 T800 10"
          stroke="#C8B69A"
          strokeWidth="2.5"
          strokeDasharray="6 4"
          fill="none"
        />
        {colors.map((c, idx) => {
          const x = 44 + idx * 96;
          const yOffset = idx % 2 === 0 ? 15 : 19;
          return (
            <g key={idx} transform={`translate(${x}, ${yOffset})`}>
              <path
                d="M-26 0 L26 0 L0 30 Z"
                fill={c}
                stroke={c}
                strokeWidth="3"
                strokeLinejoin="round"
                style={{ filter: 'drop-shadow(0 3px 2px rgba(43,35,29,0.22))' }}
              />
              <path
                d="M-18 4 L18 4 L0 23 Z"
                stroke="rgba(255,250,240,0.68)"
                strokeWidth="1.2"
                strokeDasharray="3 3"
                fill="none"
              />
              <circle cx="0" cy="2" r="2" fill="#F5EFE3" />
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export const StitchedBadge: React.FC<{
  children: React.ReactNode;
  bg?: string;
  text?: string;
  tilt?: string;
  className?: string;
}> = ({ children, bg = 'bg-mustard', text = 'text-espresso', tilt = '-rotate-1', className = '' }) => (
  <span
    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-hand font-bold text-xs md:text-sm tracking-wide shadow-felt-sm relative ${bg} ${text} ${tilt} ${className}`}
  >
    <span className="absolute inset-[3px] rounded-full border border-dashed border-current opacity-35 pointer-events-none" />
    {children}
  </span>
);

/** Handcrafted SVG diagrams for Certiport-style 'visual' / hot-area exam questions */
export const VisualQuestionGraphic: React.FC<{ visualKey?: string; selected?: boolean }> = ({
  visualKey,
  selected = false,
}) => {
  const stroke = selected ? '#D25A43' : '#24646B';
  switch (visualKey) {
    case 'prompt-weak':
      return (
        <svg viewBox="0 0 220 112" className="w-full h-24 rounded-xl bg-cream-light border border-cream-edge">
          <rect x="14" y="18" width="192" height="76" rx="12" fill="#FBF7F0" stroke="#DFD2BC" strokeDasharray="5 4" strokeWidth="2" />
          <rect x="28" y="34" width="90" height="14" rx="7" fill="#D8CFC0" />
          <rect x="28" y="56" width="60" height="10" rx="5" fill="#E6DEC8" />
          <circle cx="178" cy="56" r="18" fill="#F4DFD9" stroke="#D25A43" strokeWidth="2" />
          <text x="178" y="61" textAnchor="middle" fill="#A9412E" fontSize="14" fontWeight="800">?</text>
        </svg>
      );
    case 'prompt-structured':
      return (
        <svg viewBox="0 0 220 112" className="w-full h-24 rounded-xl bg-cream-light border border-cream-edge">
          <rect x="12" y="10" width="196" height="92" rx="12" fill="#FBF7F0" stroke={stroke} strokeDasharray="5 4" strokeWidth="2" />
          <rect x="24" y="20" width="68" height="16" rx="8" fill="#24646B" />
          <text x="58" y="31" textAnchor="middle" fill="#FBF7F0" fontSize="8" fontWeight="700">ROLE</text>
          <rect x="98" y="20" width="96" height="16" rx="8" fill="#E5A931" />
          <text x="146" y="31" textAnchor="middle" fill="#2B231D" fontSize="8" fontWeight="700">CONTEXT</text>
          <rect x="24" y="44" width="84" height="16" rx="8" fill="#5B7E62" />
          <text x="66" y="55" textAnchor="middle" fill="#FBF7F0" fontSize="8" fontWeight="700">TASK</text>
          <rect x="114" y="44" width="80" height="16" rx="8" fill="#D25A43" />
          <text x="154" y="55" textAnchor="middle" fill="#FBF7F0" fontSize="8" fontWeight="700">FORMAT</text>
          <rect x="24" y="70" width="170" height="20" rx="6" fill="#E3ECE4" />
          <text x="109" y="83" textAnchor="middle" fill="#2B231D" fontSize="8" fontWeight="700">+ EXAMPLES (FEW-SHOT)</text>
        </svg>
      );
    case 'prompt-stuffed':
      return (
        <svg viewBox="0 0 220 112" className="w-full h-24 rounded-xl bg-cream-light border border-cream-edge">
          <rect x="14" y="12" width="192" height="88" rx="12" fill="#F4DFD9" stroke="#C98A7A" strokeDasharray="4 4" strokeWidth="2" />
          {[22, 34, 46, 58, 70, 82].map((y, i) => (
            <rect key={y} x="26" y={y} width={i % 2 === 0 ? 168 : 148} height="6" rx="3" fill="#B57B6D" opacity="0.7" />
          ))}
          <text x="110" y="96" textAnchor="middle" fill="#8F3524" fontSize="7.5" fontWeight="700">NO STRUCTURE · CONTRADICTIONS</text>
        </svg>
      );
    case 'prompt-bias':
      return (
        <svg viewBox="0 0 220 112" className="w-full h-24 rounded-xl bg-cream-light border border-cream-edge">
          <rect x="14" y="18" width="192" height="76" rx="12" fill="#FBF0D1" stroke="#E5A931" strokeDasharray="5 4" strokeWidth="2" />
          <line x1="65" y1="68" x2="155" y2="48" stroke="#A9412E" strokeWidth="4" strokeLinecap="round" />
          <polygon points="110,60 100,82 120,82" fill="#2B231D" />
          <circle cx="72" cy="54" r="10" fill="#D25A43" />
          <circle cx="148" cy="36" r="10" fill="#3F6A8A" />
          <text x="110" y="92" textAnchor="middle" fill="#8F3524" fontSize="7.5" fontWeight="700">LEADING / BIASED PREMISE</text>
        </svg>
      );
    case 'curve-good':
      return (
        <svg viewBox="0 0 220 116" className="w-full h-24 rounded-xl bg-cream-light border border-cream-edge">
          <line x1="28" y1="92" x2="196" y2="92" stroke="#5D5045" strokeWidth="2" />
          <line x1="28" y1="92" x2="28" y2="16" stroke="#5D5045" strokeWidth="2" />
          <path d="M36 82 Q110 46 186 24" stroke="#5B7E62" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          {[[44,78],[68,62],[92,56],[118,46],[144,38],[172,28]].map(([x,y],i)=>(
            <circle key={i} cx={x} cy={y} r="4" fill="#24646B" />
          ))}
          <text x="112" y="108" textAnchor="middle" fill="#436049" fontSize="8" fontWeight="700">MODEL A</text>
        </svg>
      );
    case 'curve-overfit':
      return (
        <svg viewBox="0 0 220 116" className="w-full h-24 rounded-xl bg-cream-light border border-cream-edge">
          <line x1="28" y1="92" x2="196" y2="92" stroke="#5D5045" strokeWidth="2" />
          <line x1="28" y1="92" x2="28" y2="16" stroke="#5D5045" strokeWidth="2" />
          <path d="M40 84 C52 24, 62 96, 82 52 C98 18, 114 88, 134 40 C150 12, 168 78, 184 22" stroke="#D25A43" strokeWidth="3" fill="none" strokeLinecap="round" />
          {[[42,76],[62,74],[84,50],[108,58],[134,38],[162,48],[184,22]].map(([x,y],i)=>(
            <circle key={i} cx={x} cy={y} r="4" fill="#2B231D" />
          ))}
          <text x="112" y="108" textAnchor="middle" fill="#A9412E" fontSize="8" fontWeight="700">MODEL B</text>
        </svg>
      );
    case 'curve-underfit':
      return (
        <svg viewBox="0 0 220 116" className="w-full h-24 rounded-xl bg-cream-light border border-cream-edge">
          <line x1="28" y1="92" x2="196" y2="92" stroke="#5D5045" strokeWidth="2" />
          <line x1="28" y1="92" x2="28" y2="16" stroke="#5D5045" strokeWidth="2" />
          <line x1="34" y1="60" x2="188" y2="54" stroke="#E5A931" strokeWidth="3.5" strokeLinecap="round" />
          {[[44,84],[70,66],[96,42],[122,26],[150,36],[176,72]].map(([x,y],i)=>(
            <circle key={i} cx={x} cy={y} r="4" fill="#3F6A8A" />
          ))}
          <text x="112" y="108" textAnchor="middle" fill="#8C6210" fontSize="8" fontWeight="700">MODEL C</text>
        </svg>
      );
    case 'split-leak':
      return (
        <svg viewBox="0 0 220 112" className="w-full h-24 rounded-xl bg-cream-light border border-cream-edge">
          <rect x="20" y="24" width="110" height="30" rx="8" fill="#24646B" />
          <text x="75" y="43" textAnchor="middle" fill="#FBF7F0" fontSize="9" fontWeight="700">TRAIN (80%)</text>
          <rect x="136" y="24" width="64" height="30" rx="8" fill="#E5A931" />
          <text x="168" y="43" textAnchor="middle" fill="#2B231D" fontSize="9" fontWeight="700">TEST</text>
          <path d="M168 58 C168 78, 75 78, 75 58" stroke="#D25A43" strokeWidth="2.5" strokeDasharray="4 3" fill="none" />
          <text x="120" y="92" textAnchor="middle" fill="#A9412E" fontSize="8" fontWeight="700">DATA LEAKAGE</text>
        </svg>
      );
    case 'split-clean':
      return (
        <svg viewBox="0 0 220 112" className="w-full h-24 rounded-xl bg-cream-light border border-cream-edge">
          <rect x="18" y="28" width="96" height="32" rx="8" fill="#24646B" />
          <text x="66" y="48" textAnchor="middle" fill="#FBF7F0" fontSize="9" fontWeight="700">TRAIN 70%</text>
          <rect x="120" y="28" width="40" height="32" rx="8" fill="#E5A931" />
          <text x="140" y="48" textAnchor="middle" fill="#2B231D" fontSize="8" fontWeight="700">VAL</text>
          <rect x="166" y="28" width="36" height="32" rx="8" fill="#5B7E62" />
          <text x="184" y="48" textAnchor="middle" fill="#FBF7F0" fontSize="7.5" fontWeight="700">TEST</text>
          <text x="110" y="88" textAnchor="middle" fill="#436049" fontSize="8" fontWeight="700">ISOLATED &amp; UNSEEN</text>
        </svg>
      );
    case 'rag-grounded':
      return (
        <svg viewBox="0 0 220 112" className="w-full h-24 rounded-xl bg-cream-light border border-cream-edge">
          <rect x="14" y="34" width="54" height="44" rx="8" fill="#24646B" />
          <text x="41" y="54" textAnchor="middle" fill="#FBF7F0" fontSize="7.5" fontWeight="700">PDF</text>
          <text x="41" y="65" textAnchor="middle" fill="#FBF7F0" fontSize="7.5" fontWeight="700">DOCS</text>
          <path d="M70 56 L88 56" stroke="#2B231D" strokeWidth="2.5" markerEnd="url(#arr)" />
          <rect x="90" y="34" width="50" height="44" rx="8" fill="#E5A931" />
          <text x="115" y="59" textAnchor="middle" fill="#2B231D" fontSize="8" fontWeight="700">LLM</text>
          <path d="M142 56 L158 56" stroke="#2B231D" strokeWidth="2.5" />
          <rect x="160" y="34" width="46" height="44" rx="8" fill="#5B7E62" />
          <text x="183" y="54" textAnchor="middle" fill="#FBF7F0" fontSize="7.5" fontWeight="700">CITED</text>
          <text x="183" y="65" textAnchor="middle" fill="#FBF7F0" fontSize="7.5" fontWeight="700">OUT</text>
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 220 112" className="w-full h-24 rounded-xl bg-cream-light border border-cream-edge">
          <rect x="18" y="20" width="184" height="72" rx="12" fill="#E3ECE4" stroke="#5B7E62" strokeDasharray="5 4" strokeWidth="2" />
          <circle cx="110" cy="56" r="18" fill="#24646B" />
          <text x="110" y="60" textAnchor="middle" fill="#FBF7F0" fontSize="11" fontWeight="700">AI</text>
        </svg>
      );
  }
};
