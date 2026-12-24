import type { ReactNode } from 'react';
import Link from 'next/link';
import { StickyActionBar } from './button.tsx';
import { Icon } from './icon.tsx';
import { Logo } from './logo.tsx';
import { PrintButton } from './print-button.tsx';
import { Identifier, StatusBadge } from './status.tsx';
import { ToastRegion } from './toast.tsx';

/**
 * DS «سند A4» shell (K18, KUSR-043): no sidebar and no tab bar. A plain bar with
 * the way back to «اسناد», the sheet on the subtle ground, and a toolbar as wide
 * as the sheet. On phones the bar carries the title and the PDF, and «چاپ» stays
 * reachable at the foot. The print rules in globals.css hide all of it.
 */
export function DocumentShell({
  title,
  code,
  issuedFa,
  pdfHref,
  children,
}: {
  title: string;
  code: string;
  issuedFa: string;
  pdfHref: string;
  children: ReactNode;
}) {
  const verifyHref = '/verify/' + encodeURIComponent(code);
  return (
    <>
      <a className="hz-skip-link" href="#main">
        رفتن به محتوای اصلی
      </a>
      <ToastRegion aboveBar />
      <header className="hz-topbar">
        <Link href="/documents" className="hz-icon-btn md:hidden" aria-label="بازگشت به اسناد">
          <Icon name="arrowLeft" size="md" mirror />
        </Link>
        <span className="hz-topbar__title md:hidden">
          <span className="hz-topbar__primary">{title}</span>
          <span className="hz-topbar__sub">اسناد</span>
        </span>
        <Link href="/dashboard" aria-label="همزیست — پیشخوان" className="max-md:hidden">
          <Logo size="header" />
        </Link>
        <span className="h-xl w-px bg-border-default max-md:hidden" aria-hidden="true" />
        <Link href="/documents" className="hz-link hz-link--standalone max-md:hidden" data-testid="back-to-documents">
          <Icon name="arrowLeft" size="xs" mirror />
          بازگشت به اسناد
        </Link>
      </header>
      <main id="main" tabIndex={-1} className="flex min-h-dvh flex-col gap-lg bg-bg-subtle px-lg pt-s20 pb-s64 md:pt-s32 print:bg-bg-surface print:p-0">
        <div className="hz-doc-bar mx-auto flex w-full max-w-[794px] flex-wrap items-center justify-between gap-lg">
          <div className="space-y-2xs">
            <div className="flex flex-wrap items-center gap-md">
              <h1 className="hz-h4">{title}</h1>
              <StatusBadge status="VALID" size="sm" />
            </div>
            <p className="hz-caption hz-muted flex flex-wrap items-center gap-sm">
              <Identifier value={code} />
              <span>صادرشده در {issuedFa}</span>
            </p>
          </div>
          <div role="toolbar" aria-label="کنش‌های سند" className="flex flex-wrap items-center gap-sm">
            <span className="contents max-md:hidden">
              <PrintButton tone="primary" size="sm" />
              <a href={pdfHref} className="hz-btn hz-btn--secondary hz-btn--sm" download data-testid="download-pdf">
                <Icon name="downloadSimple" size="xs" />
                دریافت PDF
              </a>
            </span>
            <Link href={verifyHref} className="hz-btn hz-btn--ghost hz-btn--sm" data-testid="verify-document">
              <Icon name="sealCheck" size="xs" />
              استعلام اصالت
            </Link>
          </div>
        </div>
        {children}
      </main>
      <StickyActionBar label="چاپ و دریافت سند" context={code} className="md:hidden">
        <PrintButton />
        <a href={pdfHref} className="hz-btn hz-btn--primary" download>
          <Icon name="downloadSimple" size="sm" />
          دریافت PDF
        </a>
      </StickyActionBar>
    </>
  );
}
