import { useState } from 'react';

interface EditorialImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function EditorialImage({
  src,
  alt,
  className = '',
  fallbackTitle = 'Cricket Dispatch',
}: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`relative flex flex-col items-center justify-center bg-gradient-to-br from-[#ede7db] via-[#e4ddd0] to-[#d9d0c0] text-[#44403c] p-6 overflow-hidden ${className}`}
      >
        <svg
          width="44"
          height="44"
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
          className="mb-3 opacity-70"
        >
          <circle cx="24" cy="24" r="18" stroke="#9a3412" strokeWidth="1.75" />
          <path
            d="M15 11.5C19 18 19 30 15 36.5M33 11.5C29 18 29 30 33 36.5"
            stroke="#9a3412"
            strokeWidth="1.5"
            strokeDasharray="2 2"
          />
          <line x1="24" y1="6" x2="24" y2="42" stroke="#1e3a8a" strokeWidth="1.25" strokeOpacity="0.4" />
        </svg>
        <p className="font-serif text-sm text-center text-stone-700 max-w-xs line-clamp-2">
          {fallbackTitle}
        </p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
