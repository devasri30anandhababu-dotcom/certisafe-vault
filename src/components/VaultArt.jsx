// Uses public/images/hero.jpg when you add one; otherwise draws the built-in artwork.
import { useState } from 'react';

export default function VaultArt() {
  const [photo, setPhoto] = useState(true);
  if (photo) return <img className="hero-photo" src="/images/hero.jpg" alt="Digital certificate security" onError={() => setPhoto(false)} />;
  return (
    <svg className="vault" viewBox="0 0 640 500" role="img" aria-label="A glowing security shield protecting digital certificates">
      <defs>
        <linearGradient id="face" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#5A4C2A" /><stop offset=".5" stopColor="#2A2418" /><stop offset="1" stopColor="#100E0A" /></linearGradient>
        <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#FFF0C2" /><stop offset=".45" stopColor="#D4AF5A" /><stop offset="1" stopColor="#8A6A22" /></linearGradient>
        <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#FFF1CC" stopOpacity=".3" /><stop offset="1" stopColor="#D4AF5A" stopOpacity=".06" /></linearGradient>
        <radialGradient id="halo"><stop stopColor="#D4AF5A" stopOpacity=".55" /><stop offset="1" stopColor="#D4AF5A" stopOpacity="0" /></radialGradient>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      <ellipse cx="320" cy="420" rx="260" ry="75" fill="url(#halo)" />
      <g fill="none" stroke="#D4AF5A" strokeWidth="2"><ellipse cx="320" cy="420" rx="215" ry="52" opacity=".35" /><ellipse cx="320" cy="420" rx="150" ry="36" opacity=".7" /><g opacity=".55"><path d="M20 90h80l35 35h50"/><circle cx="185" cy="125" r="4"/><path d="M620 110h-85l-30 30h-50"/><circle cx="455" cy="140" r="4"/><path d="M30 330h90l30-30h50"/><circle cx="200" cy="300" r="4"/><path d="M610 340h-100l-35-35h-30"/><circle cx="445" cy="305" r="4"/></g></g>
      {[[58, 150, -12], [452, 165, 12]].map(([x, y, r]) => (
        <g key={x} transform={`rotate(${r} ${x + 65} ${y + 85})`}>
          <rect x={x} y={y} width="130" height="174" rx="10" fill="url(#glass)" stroke="#E8C877" strokeOpacity=".7" />
          <path d={`M${x + 22} ${y + 34}h86M${x + 22} ${y + 62}h70M${x + 22} ${y + 84}h86M${x + 22} ${y + 106}h56`} stroke="#F4E4B8" strokeOpacity=".65" strokeWidth="6" strokeLinecap="round" />
          <circle cx={x + 95} cy={y + 140} r="16" fill="none" stroke="#D4AF5A" strokeWidth="5" />
        </g>
      ))}
      <path d="M332 56l134 52v100c0 92-56 158-134 196-78-38-134-104-134-196V108z" fill="#080705" />
      <path d="M320 50l134 52v100c0 92-56 158-134 196-78-38-134-104-134-196V102z" fill="url(#face)" stroke="url(#rim)" strokeWidth="8" filter="url(#glow)" />
      <path d="M320 78l108 42v82c0 74-44 130-108 164-64-34-108-90-108-164v-82z" fill="none" stroke="#E8C877" strokeOpacity=".35" strokeWidth="2" />
      <path d="M320 78v288c-64-34-108-90-108-164v-82z" fill="#fff" opacity=".06" />
      <g filter="url(#glow)" fill="none" stroke="#FFE7A8" strokeWidth="11" strokeLinecap="round">
        <path d="M290 205v-28a30 30 0 0 1 60 0v28" />
        <rect x="270" y="205" width="100" height="78" rx="14" fill="#2A2418" />
        <path d="M320 235v20" />
      </g>
    </svg>
  );
}
