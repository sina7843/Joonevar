import Link from 'next/link';
import { guardRoute } from '../../../src/authz/guard.ts';
import { AccessDenied } from '../../../src/ui/access-denied.tsx';
import { OpsShell, ADMIN_NAV } from '../../../src/ui/shell.tsx';
import { Alert } from '../../../src/ui/alert.tsx';
import { AuditTable } from '../../../src/ui/audit-row.tsx';
import { Button, ButtonLink } from '../../../src/ui/button.tsx';
import { EmptyState } from '../../../src/ui/states.tsx';
import { JalaliDateField, SelectField, TextField } from '../../../src/ui/field.tsx';
import { Pagination } from '../../../src/ui/pagination.tsx';
import { hrefWith, param } from '../../../src/ui/queue-head.tsx';
import { auditTargetFa, auditVerbFa } from '../../../src/audit/labels.ts';
import { formatJalaliInput } from '../../../src/domain/jalali.ts';
import { db } from '../../../src/db/client.ts';
import { auditActions, auditHistoryPage, auditTargetTypes } from '../../../src/operations/service.ts';

export const dynamic = 'force-dynamic';

const FILTERS = ['target', 'action', 'person', 'subject', 'from', 'to'] as const;

/**
 * The operational history — §21.4, §23.3 — DS *AuditRow*: newest first, 50 a
 * page, filtered by date range, person, action and subject.
 *
 * It reads the audit rows the feature modules wrote, with the redaction they
 * applied at write time. It is a viewer: nothing here can change a record.
 */
export default async function AdminAuditPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const guard = await guardRoute('/admin/audit');
  if (!guard.ok) return <AccessDenied error={guard.denied} />;

  const raw = await searchParams;
  const asked: Partial<Record<(typeof FILTERS)[number], string>> = {};
  for (const key of FILTERS) {
    const value = param(raw[key])?.trim();
    if (value) asked[key] = value;
  }
  const page = Number(param(raw['page']));

  const [history, targets, actions] = await Promise.all([
    auditHistoryPage(
      db(),
      guard.actor,
      { targetType: asked.target, action: asked.action, person: asked.person, subject: asked.subject, from: asked.from, to: asked.to },
      Number.isSafeInteger(page) && page >= 1 ? page : 1,
    ),
    auditTargetTypes(db(), guard.actor),
    auditActions(db(), guard.actor),
  ]);

  const targetName = (value: string) => auditTargetFa(value) ?? value;
  const actionName = (value: string) => [auditVerbFa(value), value].filter(Boolean).join(' — ');
  const active = [
    asked.target ? 'موضوع: ' + targetName(asked.target) : null,
    asked.action ? 'کنش: ' + (auditVerbFa(asked.action) ?? asked.action) : null,
    asked.person ? 'انجام‌دهنده: ' + asked.person : null,
    asked.subject ? 'شناسه: ' + asked.subject : null,
    asked.from && formatJalaliInput(asked.from) ? 'از ' + formatJalaliInput(asked.from) : null,
    asked.to && formatJalaliInput(asked.to) ? 'تا ' + formatJalaliInput(asked.to) : null,
  ].filter((text): text is string => text !== null);
  const clear = (
    <ButtonLink tone="secondary" size="sm" href="/admin/audit" data-testid="audit-clear">
      پاک کردن فیلترها
    </ButtonLink>
  );

  return (
    <OpsShell
      actor={guard.actor}
      title="تاریخچه"
      pathname="/admin/audit"
      nav={ADMIN_NAV}
      meta={
        <p className="hz-page-header__meta">
          <span className="hz-page-header__meta-item">{history.total.toLocaleString('fa-IR') + ' رویداد، تازه‌ترین در بالا'}</span>
        </p>
      }
    >
      <Alert tone="info" title="این صفحه فقط خواندنی است">
        <span data-testid="audit-readonly">
          رویدادها همان‌جایی ثبت شده‌اند که تغییر رخ داده است؛ از این صفحه هیچ رکوردی تغییر نمی‌کند و مقادیر
          حساس در زمان ثبت حذف شده‌اند.
        </span>
      </Alert>

      {/* Remounted when the URL changes: the fields are uncontrolled and would keep a cleared filter. */}
      <form
        key={FILTERS.map((name) => asked[name] ?? '').join('|')}
        method="get"
        action="/admin/audit"
        role="search"
        aria-label="فیلترهای تاریخچه"
        className="hz-card grid items-start gap-md md:grid-cols-2 lg:grid-cols-3"
        data-testid="audit-filters"
      >
        <JalaliDateField label="از تاریخ" name="from" defaultValue={asked.from && formatJalaliInput(asked.from) ? asked.from : ''} testId="audit-from" />
        <JalaliDateField label="تا تاریخ" name="to" defaultValue={asked.to && formatJalaliInput(asked.to) ? asked.to : ''} testId="audit-to" />
        <TextField label="نام انجام‌دهنده" name="person" defaultValue={asked.person ?? ''} data-testid="audit-person" />
        <SelectField
          label="نوع موضوع"
          name="target"
          placeholder="همه"
          defaultValue={asked.target ?? ''}
          options={targets.map((value) => ({ value, label: targetName(value) }))}
          data-testid="audit-target"
        />
        <SelectField
          label="کنش"
          name="action"
          placeholder="همه"
          defaultValue={asked.action ?? ''}
          options={actions.map((value) => ({ value, label: actionName(value) }))}
          data-testid="audit-action-filter"
        />
        <TextField label="کلید یا شناسه موضوع" name="subject" dir="ltr" defaultValue={asked.subject ?? ''} data-testid="audit-subject" />
        <div className="flex flex-wrap gap-sm md:col-span-full">
          <Button type="submit" tone="secondary">
            اعمال فیلترها
          </Button>
          {active.length > 0 ? clear : null}
        </div>
      </form>

      {history.items.length === 0 ? (
        <EmptyState
          title={active.length > 0 ? 'تغییری با این فیلتر ثبت نشده است' : 'رویدادی ثبت نشده است'}
          description={active.length > 0 ? active.join('، ') : 'با انجام اولین عملیات، سوابق اینجا دیده می‌شوند.'}
          action={active.length > 0 ? clear : undefined}
        />
      ) : (
        <>
          <div data-testid="audit-list">
            <AuditTable entries={history.items} />
          </div>
          <Pagination
            page={history.page}
            pageSize={history.pageSize}
            total={history.total}
            totalPages={history.totalPages}
            hrefFor={(n) => hrefWith('/admin/audit', asked, { page: n > 1 ? String(n) : undefined })}
            label="صفحه‌بندی تاریخچه"
          />
        </>
      )}
    </OpsShell>
  );
}
