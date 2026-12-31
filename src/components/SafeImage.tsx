import { useState } from 'react';

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
}: {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`bg-gradient-to-br from-[#E6F2FB] via-[#F4F9FD] to-[#E6FAF7] flex items-center justify-center p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <span className="text-sm font-medium text-[#0877C9]/80">{fallbackTitle || alt}</span>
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
      loading="lazy"
    />
  );
}
