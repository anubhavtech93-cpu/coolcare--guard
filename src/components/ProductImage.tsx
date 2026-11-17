import { useState } from 'react';
import { ShieldCheck, Wind } from 'lucide-react';
import type { ProductCategory } from '../data/products';

interface ProductImageProps {
  src: string;
  alt: string;
  category: ProductCategory;
  title: string;
  className?: string;
}

export function ProductImage({
  src,
  alt,
  category,
  title,
  className = '',
}: ProductImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#F3EEE3] to-[#E7E0D0] text-[#13382C] p-6 text-center ${className}`}
      >
        {category === 'AC' ? (
          <Wind className="w-8 h-8 text-[#1D4D3D]" aria-hidden="true" />
        ) : (
          <ShieldCheck className="w-8 h-8 text-[#1D4D3D]" aria-hidden="true" />
        )}
        <span className="text-xs font-medium text-[#3E6B5B] max-w-[18ch]">{title}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
