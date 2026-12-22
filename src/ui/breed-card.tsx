import Link from 'next/link';
import { RecordImage } from './record-image.tsx';
import { SIZE_FA } from '../breeds/model.ts';

const fa = (n: number) => n.toLocaleString('fa-IR');

/**
 * DS *BreedCard* tile (CMPA1-032): 4:3 photo, Persian name, the English name
 * isolated LTR, and «گروه ۱، بزرگ» — «گروه —» when the FCI group is unknown.
 * One component for `/breeds` and the home section.
 */
export function BreedCard({
  breed,
  heading = 'h3',
  testId,
}: {
  breed: {
    readonly slug: string;
    readonly nameFa: string;
    readonly nameEn: string | null;
    readonly fciGroup: number | null;
    readonly size: string | null;
    readonly imageFileId: string | null;
    readonly imageAltFa: string | null;
  };
  /** `span` where the tiles sit in a row without their own heading level. */
  heading?: 'h3' | 'span';
  testId?: string;
}) {
  const Name = heading;
  const size = breed.size !== null ? (SIZE_FA as Record<string, string>)[breed.size] ?? null : null;
  return (
    <Link href={'/breeds/' + breed.slug} className="hz-animal-tile hz-card--interactive h-full" data-testid={testId}>
      <RecordImage variant="4x3" fileId={breed.imageFileId} altFa={breed.imageAltFa} />
      <div className="hz-animal-tile__body">
        <Name className="hz-breed__name">{breed.nameFa}</Name>
        {breed.nameEn ? (
          <bdi className="hz-breed__en" dir="ltr">
            {breed.nameEn}
          </bdi>
        ) : null}
        <span className="hz-breed__meta">{['گروه ' + (breed.fciGroup !== null ? fa(breed.fciGroup) : '—'), size].filter(Boolean).join('، ')}</span>
      </div>
    </Link>
  );
}
