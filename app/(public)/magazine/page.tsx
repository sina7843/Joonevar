import type { Metadata } from 'next';
import { db } from '../../../src/db/client.ts';
import { publicContentList } from '../../../src/content/service.ts';
import { KIND_FA, KIND_PATH, KIND_PLURAL_FA } from '../../../src/content/model.ts';
import { buildMetadata } from '../../../src/seo/metadata.ts';
import { site } from '../../../src/public/request.ts';
import { ArticleCard } from '../../../src/ui/article-card.tsx';
import { Breadcrumbs } from '../../../src/ui/breadcrumbs.tsx';
import { PageHeader, SectionHeader } from '../../../src/ui/section-header.tsx';

export const dynamic = 'force-dynamic';

const TITLE = 'مجله';
const DESCRIPTION = 'آموزش‌ها، خبرها و اطلاعیه‌های همزیست در یک‌جا.';
const CRUMBS = [
  { name: 'خانه', path: '/' },
  { name: TITLE, path: '/magazine' },
];
const KINDS = ['ARTICLE', 'NEWS', 'ANNOUNCEMENT'] as const;

export function generateMetadata(): Metadata {
  return buildMetadata({ title: TITLE, description: DESCRIPTION, path: '/magazine' }, site());
}

/** The landing of the «مجله» group (KPUB-016, DEC-0287): the newest of each kind, each linking to its full list. */
export default async function MagazinePage() {
  const lists = await Promise.all(KINDS.map((kind) => publicContentList(db(), { kind, page: 1, pageSize: 3 })));
  return (
    <div className="space-y-s48 lg:space-y-s64">
      <div className="space-y-md">
        <Breadcrumbs items={CRUMBS} origin={site().origin} />
        <PageHeader title={TITLE} meta={[DESCRIPTION]} />
      </div>
      {KINDS.map((kind, index) => {
        const { items } = lists[index]!;
        const base = KIND_PATH[kind]!;
        const id = 'magazine-' + kind.toLowerCase();
        return (
          <section key={kind} aria-labelledby={id} className="space-y-md">
            <SectionHeader id={id} title={KIND_PLURAL_FA[kind]} link={{ href: base }} />
            {items.length === 0 ? (
              <p className="hz-body-sm text-text-secondary">هنوز مطلبی در این بخش منتشر نشده است.</p>
            ) : (
              <ul className="grid gap-s20 md:grid-cols-2 lg:grid-cols-3">
                {items.map((item) => (
                  <li key={item.slug}>
                    <ArticleCard
                      href={base + '/' + item.slug}
                      title={item.titleFa}
                      summary={item.summaryFa}
                      tag={KIND_FA[kind]}
                      category={item.categoryNameFa}
                      image={{ fileId: item.imageFileId, altFa: item.imageAltFa }}
                      date={item.publishAt}
                      readMinutes={item.readMinutes}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
