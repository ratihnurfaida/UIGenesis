import { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';

interface PhotoFrameProps {
  src: string;
  alt: string;
  caption?: string;
  className?: string;
  imgClassName?: string;
}

export function PhotoFrame({
  src,
  alt,
  caption,
  className = '',
  imgClassName = '',
}: PhotoFrameProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F2EAE0] border border-[#E6DDD2] text-[#555555] p-6 text-center ${className}`}
      >
        <UtensilsCrossed className="w-7 h-7 mb-2 text-[#B57647]" strokeWidth={1.5} />
        <p className="text-sm font-medium text-[#2B1E17]">{caption || alt}</p>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-[#F2EAE0] ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${imgClassName}`}
      />
    </div>
  );
}
