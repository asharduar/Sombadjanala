import { useEffect, useState } from 'react';
import { Newspaper } from 'lucide-react';
import { CATEGORY_MAP, isSafeHttpUrl } from '../lib/constants';
import { useLang } from '../contexts/LangContext';

interface ArticleImageProps {
  src?: string;
  alt: string;
  category?: string;
  aspectClass?: string;
  isAiIllustration?: boolean;
  showDisclosure?: boolean;
  className?: string;
}

export function ArticleImage({
  src,
  alt,
  category = 'bangladesh',
  aspectClass = 'aspect-[16/10]',
  isAiIllustration = false,
  showDisclosure = false,
  className = '',
}: ArticleImageProps) {
  const [srcFailed, setSrcFailed] = useState(false);
  const [fallbackFailed, setFallbackFailed] = useState(false);
  const { t } = useLang();

  useEffect(() => {
    setSrcFailed(false);
    setFallbackFailed(false);
  }, [src, category]);

  const fallback = CATEGORY_MAP[category]?.fallbackImage;
  const usingPrimary = Boolean(src && isSafeHttpUrl(src) && !srcFailed);
  const resolved = usingPrimary ? src : !fallbackFailed ? fallback : undefined;

  return (
    <div className={`relative w-full overflow-hidden bg-[#E9EEF6] ${aspectClass} ${className}`}>
      {resolved ? (
        <img
          src={resolved}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => {
            if (usingPrimary) {
              setSrcFailed(true);
            } else {
              setFallbackFailed(true);
            }
          }}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#071B3A] to-[#122D5B] text-white/80 p-4 text-center">
          <Newspaper className="h-7 w-7 mb-2 opacity-75" strokeWidth={1.5} />
          <span className="text-xs leading-snug line-clamp-2 max-w-[200px]">{alt}</span>
        </div>
      )}
      {showDisclosure && isAiIllustration && (
        <span className="absolute bottom-2 right-2 bg-[#071B3A]/85 px-2 py-0.5 text-[11px] font-medium text-white">
          {t('সম্পাদকীয় অলংকরণ', 'Editorial Illustration')}
        </span>
      )}
    </div>
  );
}
