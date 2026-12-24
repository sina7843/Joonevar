import type { Metadata } from 'next';
import { db } from '../../../src/db/client.ts';
import { readSetting } from '../../../src/settings/service.ts';
import { buildMetadata } from '../../../src/seo/metadata.ts';
import { site } from '../../../src/public/request.ts';
import { Breadcrumbs } from '../../../src/ui/breadcrumbs.tsx';
import { Alert } from '../../../src/ui/alert.tsx';
import { PageHeader } from '../../../src/ui/section-header.tsx';
import { RichText } from '../../../src/content/rich-text.tsx';

export const dynamic = 'force-dynamic';

const TITLE = 'شرایط استفاده';
const CRUMBS = [
  { name: 'خانه', path: '/' },
  { name: TITLE, path: '/terms' },
];

export function generateMetadata(): Metadata {
  return buildMetadata({ title: TITLE, description: 'شرایط استفاده از سامانه همزیست.', path: '/terms' }, site());
}

/** Terms of use (DEC-0287): the text is the owner's own, read from settings; until it exists the page says so. */
export default async function TermsPage() {
  const terms = await readSetting(db(), 'guide_text.terms_of_use');
  return (
    <div className="mx-auto max-w-3xl space-y-xl">
      <Breadcrumbs items={CRUMBS} origin={site().origin} />
      <PageHeader title={TITLE} />
      {terms.configured ? (
        <div className="hz-card" data-testid="terms-text">
          <RichText source={String(terms.value)} />
        </div>
      ) : (
        <Alert tone="info" title="متن شرایط استفاده هنوز منتشر نشده است">
          <span data-testid="terms-missing">این متن پس از ثبت در همین صفحه دیده می‌شود.</span>
        </Alert>
      )}
    </div>
  );
}
