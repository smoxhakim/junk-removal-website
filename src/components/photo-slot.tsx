import Image, { type StaticImageData } from 'next/image';
import { Camera } from 'lucide-react';
import { cn } from '@/lib/utils';

// DESIGN.md "Photography": real crew and job photos are the main trust signal.
// Until the owner supplies them, each slot shows a clearly marked neutral
// placeholder, never a stock or AI-generated photo.

export type PhotoRatio = '3:2' | '4:3' | '4:5' | 'hero';

const RATIO_CLASSES: Record<PhotoRatio, string> = {
  '3:2': 'aspect-[3/2]',
  '4:3': 'aspect-[4/3]',
  '4:5': 'aspect-[4/5]', // crew portraits
  hero: 'aspect-[4/3] lg:aspect-[3/2]', // 4:3 on phones, 3:2 on desktop
};

export const PHOTO_PLACEHOLDER_TEXT = 'Real photo from the owner';

type CommonProps = {
  ratio: PhotoRatio;
  /** Solid ink chip in the top-left corner (before/after pairs). */
  label?: 'Before' | 'After';
  className?: string;
};

type PlaceholderProps = CommonProps & {
  src?: undefined;
  /** Extra line under the placeholder text, e.g. "4:3 · hero". */
  hint?: string;
};

type ImageProps = CommonProps & {
  src: string | StaticImageData;
  /** Describe the job or the person's role. */
  alt: string;
  sizes: string;
  /**
   * Only for the hero photo (the likely LCP element): preloads it. next/image's
   * `priority` is deprecated in Next.js 16 in favour of `preload`.
   */
  preload?: boolean;
};

export type PhotoSlotProps = PlaceholderProps | ImageProps;

export function PhotoSlot(props: PhotoSlotProps) {
  const { ratio, label, className } = props;
  const frame = cn('relative overflow-hidden rounded-lg bg-surface-2', RATIO_CLASSES[ratio], className);
  const chip = label ? (
    <span className="absolute left-sm top-sm z-10 rounded-sm bg-ink-chip px-sm py-xs text-label font-bold leading-none text-on-ink-chip">
      {label}
    </span>
  ) : null;

  if (props.src === undefined) {
    return (
      <div
        role="img"
        // The chip inside is hidden by role="img", so the Before/After label goes in the name.
        aria-label={`${label ? `${label} photo placeholder` : 'Photo placeholder'}: ${PHOTO_PLACEHOLDER_TEXT.toLowerCase()}`}
        data-placeholder=""
        className={cn(frame, 'grid place-items-center border-1.5 border-dashed border-border p-md text-center text-text-muted')}
      >
        {chip}
        <div>
          <Camera aria-hidden="true" className="mx-auto mb-xs size-7" strokeWidth={1.6} />
          <p className="text-label font-normal">{PHOTO_PLACEHOLDER_TEXT}</p>
          {props.hint ? <p className="mt-xs text-label font-normal tabular-nums">{props.hint}</p> : null}
        </div>
      </div>
    );
  }

  return (
    <div className={frame}>
      <Image src={props.src} alt={props.alt} sizes={props.sizes} preload={props.preload} fill className="object-cover" />
      {chip}
    </div>
  );
}
