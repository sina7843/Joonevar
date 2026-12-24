import { LoadingState } from '../../../../src/ui/states.tsx';
import { PageHeaderSkeleton } from '../../../../src/ui/section-header.tsx';

/* List route only; detail pages keep a real 404 (DEC-0157). */
export default function MatingPermitsLoading() {
  return (
    <div className="space-y-lg">
      <PageHeaderSkeleton />
      <LoadingState variant="table" rows={4} label="در حال بارگذاری مجوزهای جفت‌گیری" />
    </div>
  );
}
