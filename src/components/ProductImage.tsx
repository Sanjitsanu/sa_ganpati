import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';

interface ProductImageProps {
  imageId?: string | null;
  imageUrl?: string | null;
  alt: string;
  className?: string;
}

export const ProductImage: React.FC<ProductImageProps> = ({
  imageUrl,
  alt,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (!imageUrl || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F3EFE8] text-[#78716C] px-3 text-center ${className}`}
        aria-label={alt}
      >
        <ImageOff className="w-6 h-6 mb-1.5 opacity-60" strokeWidth={1.5} />
        <span className="text-xs font-medium leading-tight line-clamp-2 max-w-[14ch]">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
