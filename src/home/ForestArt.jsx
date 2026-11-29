// Stand-in artwork for the Magical Chess Forest. A real picture placed in src/assets/forest/
// (for example pogo.jpg) is picked up at build time and replaces the matching drawing here.
const FILES = import.meta.glob('../assets/forest/*.{jpg,jpeg,png,webp,avif}', { eager: true, query: '?url', import: 'default' });
const ARTWORK = Object.fromEntries(Object.entries(FILES).map(([path, url]) => [path.split('/').pop().replace(/\.\w+$/, ''), url]));

export function ForestImage({ name, alt = '', className = '', children }) {
  if (ARTWORK[name]) return <img className={`fx-img ${className}`} src={ARTWORK[name]} alt={alt} loading="lazy" />;
  return <span className={`fx-art ${className}`} role={alt ? 'img' : undefined} aria-label={alt || undefined}>{children}</span>;
}

const Eyes = ({ y = 58, dx = 14, r = 4.2 }) => (
  <g fill="#1F1A17">
    <circle cx={60 - dx} cy={y} r={r} /><circle cx={60 + dx} cy={y} r={r} />
    <circle cx={60 - dx + 1.4} cy={y - 1.4} r="1.3" fill="#fff" /><circle cx={60 + dx + 1.4} cy={y - 1.4} r="1.3" fill="#fff" />
  </g>
);

export function Friend({ id, size = 120 }) {
  const common = { viewBox: '0 0 120 120', width: size, height: size, 'aria-hidden': true };
  if (id === 'pogo') {
    return (
      <svg {...common}>
        <circle cx="32" cy="30" r="15" fill="#25201D" /><circle cx="88" cy="30" r="15" fill="#25201D" />
        <circle cx="60" cy="62" r="42" fill="#FFFDF9" stroke="#E7DDD0" strokeWidth="2" />
        <ellipse cx="45" cy="58" rx="13" ry="15" fill="#25201D" transform="rotate(24 45 58)" /><ellipse cx="75" cy="58" rx="13" ry="15" fill="#25201D" transform="rotate(-24 75 58)" />
        <circle cx="46" cy="57" r="4.6" fill="#fff" /><circle cx="74" cy="57" r="4.6" fill="#fff" /><circle cx="47" cy="58" r="2.6" fill="#1F1A17" /><circle cx="73" cy="58" r="2.6" fill="#1F1A17" />
        <ellipse cx="60" cy="75" rx="6" ry="4.4" fill="#25201D" /><path d="M52 83q8 8 16 0" stroke="#25201D" strokeWidth="2.8" fill="none" strokeLinecap="round" />
        <circle cx="30" cy="76" r="6" fill="#F4A9A0" opacity=".6" /><circle cx="90" cy="76" r="6" fill="#F4A9A0" opacity=".6" />
      </svg>
    );
  }
  if (id === 'fifi') {
    return (
      <svg {...common}>
        <path d="M18 18l30 20-28 22z" fill="#E4702F" /><path d="M102 18L72 38l28 22z" fill="#E4702F" />
        <path d="M24 28l16 11-14 11z" fill="#3A2318" /><path d="M96 28L80 39l14 11z" fill="#3A2318" />
        <path d="M60 28c26 0 42 18 42 36 0 6-4 10-8 14-9 14-22 28-34 28S35 92 26 78c-4-4-8-8-8-14 0-18 16-36 42-36z" fill="#F0833A" />
        <path d="M20 70c14-4 26 4 40 20 14-16 26-24 40-20-8 20-24 36-40 36S28 90 20 70z" fill="#FFF3E4" />
        <Eyes y={62} dx={17} />
        <path d="M52 84h16l-8 9z" fill="#3A2318" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <ellipse cx="45" cy="30" rx="11" ry="28" fill="#D9C3AE" transform="rotate(-10 45 30)" /><ellipse cx="75" cy="30" rx="11" ry="28" fill="#D9C3AE" transform="rotate(10 75 30)" />
      <ellipse cx="45" cy="30" rx="5" ry="19" fill="#F6BFC4" transform="rotate(-10 45 30)" /><ellipse cx="75" cy="30" rx="5" ry="19" fill="#F6BFC4" transform="rotate(10 75 30)" />
      <circle cx="60" cy="72" r="36" fill="#EAD9C8" />
      <Eyes y={66} dx={14} />
      <ellipse cx="60" cy="79" rx="4.8" ry="3.6" fill="#D9737F" /><path d="M60 82v6M52 90q8 6 16 0" stroke="#7A5747" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <rect x="55.5" y="90" width="9" height="8" rx="2" fill="#fff" stroke="#E2CFBE" />
      <circle cx="36" cy="82" r="5.5" fill="#F4A9A0" opacity=".6" /><circle cx="84" cy="82" r="5.5" fill="#F4A9A0" opacity=".6" />
    </svg>
  );
}

/** A forest clearing with the glowing Great Board and the three friends. */
export function ForestScene() {
  return (
    <span className="fx-scene">
      <svg viewBox="0 0 600 460" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="fx-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#103428" /><stop offset="1" stopColor="#2E6A4C" /></linearGradient>
          <radialGradient id="fx-glow" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#FFE59A" stopOpacity=".9" /><stop offset="1" stopColor="#FFE59A" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width="600" height="460" fill="url(#fx-sky)" />
        <circle cx="470" cy="82" r="34" fill="#FFF1C4" /><circle cx="486" cy="72" r="30" fill="#17402F" />
        {[[40, 250, 1.2], [112, 220, .9], [520, 236, 1.15], [575, 270, .9], [190, 205, .65], [415, 200, .7]].map(([x, y, s]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${s})`}><path d="M0-110L44-40H22L58 22H30L66 86H-66L-30 22H-58L-22-40H-44z" fill="#14392B" /><rect x="-8" y="86" width="16" height="30" fill="#3B2A1E" /></g>
        ))}
        <path d="M0 340q150-70 300-20t300-10v150H0z" fill="#3F7F57" />
        <path d="M0 390q160-40 320-4t280-10v84H0z" fill="#5A9A66" />
        <path d="M260 460q10-70 60-100" stroke="#E9D3A6" strokeWidth="40" fill="none" strokeLinecap="round" opacity=".75" />
        <ellipse cx="320" cy="318" rx="150" ry="70" fill="url(#fx-glow)" />
        <g transform="translate(320 300)">
          {Array.from({ length: 16 }, (_, i) => {
            const c = i % 4; const r = Math.floor(i / 4);
            const x = (c - r) * 26; const y = (c + r) * 13 - 26;
            return <path key={i} d={`M${x} ${y - 13}L${x + 26} ${y}L${x} ${y + 13}L${x - 26} ${y}z`} fill={(c + r) % 2 ? '#8C6544' : '#FFE9B8'} />;
          })}
        </g>
      </svg>
      <span className="fx-scene-friend is-pogo"><Friend id="pogo" size={132} /></span>
      <span className="fx-scene-friend is-fifi"><Friend id="fifi" size={118} /></span>
      <span className="fx-scene-friend is-bunny"><Friend id="bunny" size={108} /></span>
      {Array.from({ length: 14 }, (_, i) => <i key={i} className="fx-firefly" style={{ left: `${(i * 47) % 96 + 2}%`, top: `${(i * 29) % 70 + 6}%`, animationDelay: `${(i % 7) * 0.45}s` }} />)}
    </span>
  );
}
