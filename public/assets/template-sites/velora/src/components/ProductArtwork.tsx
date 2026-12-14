import { useState } from 'react';
import { Package } from 'lucide-react';
import { Product } from '../types/store';

interface ProductArtworkProps {
  image?: string;
  artworkId?: Product['artworkId'];
  alt: string;
  className?: string;
}

export function ProductArtwork({ image, artworkId, alt, className = '' }: ProductArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (image && !imgFailed) {
    return (
      <img
        src={image}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  if (artworkId === 'knit-polo') {
    return (
      <div
        className={`w-full h-full bg-[#F1F5F9] flex items-center justify-center p-4 ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[210px]" fill="none">
          <rect x="20" y="138" width="200" height="14" rx="2" fill="#E2E8F0" />
          <path
            d="M84 36L52 54L36 88L60 98L70 76V142H170V76L180 98L204 88L188 54L156 36C146 44 134 48 120 48C106 48 94 44 84 36Z"
            fill="#1E3A8A"
            stroke="#172554"
            strokeWidth="2"
          />
          <path d="M96 36L120 62L144 36" stroke="#DBEAFE" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="120" y1="62" x2="120" y2="88" stroke="#172554" strokeWidth="2" />
          <circle cx="120" cy="70" r="2" fill="#EFF6FF" />
          <circle cx="120" cy="80" r="2" fill="#EFF6FF" />
        </svg>
      </div>
    );
  }

  if (artworkId === 'brass-tray') {
    return (
      <div
        className={`w-full h-full bg-[#F1F5F9] flex items-center justify-center p-4 ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[210px]" fill="none">
          <ellipse cx="120" cy="136" rx="88" ry="12" fill="#CBD5E1" />
          <path
            d="M44 96C44 84 54 78 66 78H174C186 78 196 84 196 96L184 128C182 134 176 138 168 138H72C64 138 58 134 56 128L44 96Z"
            fill="#B89352"
            stroke="#8F6E35"
            strokeWidth="2"
          />
          <rect x="64" y="92" width="112" height="32" rx="8" fill="#1E3A8A" opacity="0.9" />
          <rect x="86" y="100" width="44" height="14" rx="3" fill="#D5B87A" />
          <circle cx="152" cy="107" r="9" stroke="#D5B87A" strokeWidth="2.5" />
        </svg>
      </div>
    );
  }

  if (artworkId === 'botanical-scent') {
    return (
      <div
        className={`w-full h-full bg-[#F1F5F9] flex items-center justify-center p-4 ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[210px]" fill="none">
          <rect x="44" y="142" width="152" height="10" rx="2" fill="#CBD5E1" />
          <rect x="104" y="34" width="32" height="22" rx="3" fill="#0F172A" />
          <rect x="111" y="56" width="18" height="10" fill="#B08D57" />
          <rect
            x="78"
            y="66"
            width="84"
            height="78"
            rx="6"
            fill="#FFFFFF"
            stroke="#CBD5E1"
            strokeWidth="2"
          />
          <rect x="88" y="76" width="64" height="58" rx="3" fill="#1E40AF" opacity="0.1" />
          <rect x="92" y="84" width="56" height="42" fill="#FFFFFF" stroke="#1E40AF" strokeWidth="1.5" />
          <line x1="102" y1="98" x2="138" y2="98" stroke="#0F172A" strokeWidth="2" />
          <line x1="108" y1="108" x2="132" y2="108" stroke="#1E40AF" strokeWidth="2" />
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`w-full h-full bg-[#F1F5F9] flex flex-col items-center justify-center gap-2 p-4 text-center ${className}`}
      role="img"
      aria-label={alt}
    >
      <Package className="w-8 h-8 text-[#1E40AF]/60" />
      <span className="text-xs font-medium text-[#64748B] max-w-[180px] truncate">{alt}</span>
    </div>
  );
}
