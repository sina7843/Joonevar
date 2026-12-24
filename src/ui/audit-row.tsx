import Link from 'next/link';
import type { AuditEntry } from '../audit/service.ts';
import { asRecord, auditTargetFa, auditVerbFa, changedKeys } from '../audit/labels.ts';
import { SETTING_BY_KEY } from '../settings/keys.ts';
import { displaySetting } from '../settings/display.ts';
import { AuditText } from './audit-text.tsx';
import { DataTable, type DataColumn } from './data-table.tsx';
import { Icon } from './icon.tsx';
import { CONTEXT_LABEL_FA } from './role-switcher.tsx';
import { StatusBadge } from './status.tsx';
import { statusOf } from './status-dictionary.ts';

const DATE = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeZone: 'Asia/Tehran' });
const TIME = new Intl.DateTimeFormat('fa-IR', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tehran' });

/** Longer than this and the pair is stacked under «نمایش متن کامل». */
const INLINE_MAX = 40;

const FIELD_FA: Readonly<Record<string, string>> = {
  status: 'وضعیت',
  lifecycle: 'وضعیت',
  isActive: 'فعال',
  nameFa: 'نام فارسی',
  nameEn: 'نام لاتین',
  titleFa: 'عنوان',
  amountToman: 'مبلغ',
  version: 'نسخه',
};

/** The subject's own page, where the superadmin has one keyed by the audited id. */
function targetHref(entry: AuditEntry): string | null {
  const id = encodeURIComponent(entry.targetId);
  if (entry.targetType === 'PRODUCT_SETTING') return SETTING_BY_KEY.has(entry.targetId) ? '/admin/settings/' + id : null;
  if (entry.targetType === 'CENTRE') return '/admin/centres/' + id;
  if (entry.targetType === 'COMMUNITY') return '/admin/communities/' + id;
  if (entry.targetType === 'REFERENCE_BREED') return '/admin/breeds/' + id;
  return null;
}

/** One stored value as text; null is «تعیین‌نشده», never ۰. */
function valueText(entry: AuditEntry, key: string, value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const setting = entry.targetType === 'PRODUCT_SETTING' && key === 'value' ? SETTING_BY_KEY.get(entry.targetId) : undefined;
  if (setting) {
    // The log keeps what the operator typed, so numbers and switches may be text there.
    const typed =
      (setting.kind === 'MONEY_TOMAN' || setting.kind === 'INT') && value !== '' ? Number(value) : setting.kind === 'BOOL' ? String(value) === 'true' : value;
    return displaySetting({ configured: true, kind: setting.kind, value: (Number.isNaN(typed) ? value : typed) as never });
  }
  if (typeof value === 'boolean') return value ? 'بله' : 'خیر';
  if (typeof value === 'number') return value.toLocaleString('fa-IR') + (key.endsWith('Toman') ? ' تومان' : '');
  if (typeof value === 'string') return key.endsWith('Toman') && /^\d+$/.test(value) ? BigInt(value).toLocaleString('fa-IR') + ' تومان' : value;
  return JSON.stringify(value);
}

function Change({ entry }: { entry: AuditEntry }) {
  const from = asRecord(entry.before);
  const to = asRecord(entry.after);
  // A setting's version and «configured» flag say the same thing as its value.
  const noise = entry.targetType === 'PRODUCT_SETTING' && ('value' in from || 'value' in to) ? ['version', 'configured'] : [];
  const keys = changedKeys(entry.before, entry.after).filter((key) => !noise.includes(key));
  if (keys.length === 0) return <span className="text-text-secondary">—</span>;

  return (
    <div className="flex max-w-md flex-col gap-xs">
      {keys.map((key) => {
        const before = valueText(entry, key, from[key]);
        const after = valueText(entry, key, to[key]);
        const badge = (key === 'status' || key === 'lifecycle') && [before, after].every((text) => text === null || statusOf(text)?.labelFa);
        const show = (text: string | null) =>
          text === null ? (
            <span className="hz-audit-change__unset">تعیین‌نشده</span>
          ) : badge ? (
            <StatusBadge status={text} size="sm" />
          ) : (
            <bdi className="[overflow-wrap:anywhere]" dir="auto">
              {text}
            </bdi>
          );
        return (
          <div key={key} className="flex flex-col gap-3xs">
            {key === 'value' ? null : (
              <span className="hz-audit-target__meta">{FIELD_FA[key] ?? <bdi dir="ltr">{key}</bdi>}</span>
            )}
            {(before?.length ?? 0) > INLINE_MAX || (after?.length ?? 0) > INLINE_MAX ? (
              <AuditText before={before} after={after} />
            ) : (
              <div className="hz-audit-change">
                <span className="hz-visually-hidden">از</span>
                <span className="hz-audit-change__before">{show(before)}</span>
                <Icon name="arrowRight" size="xs" mirror className="hz-audit-change__arrow" />
                <span className="hz-visually-hidden">به</span>
                <span className="hz-audit-change__after">{show(after)}</span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Who({ entry }: { entry: AuditEntry }) {
  const system = entry.actorType === 'SYSTEM';
  const role = entry.actorContext
    ? (CONTEXT_LABEL_FA[entry.actorContext as keyof typeof CONTEXT_LABEL_FA] ?? entry.actorContext)
    : 'کاربر';
  return (
    <div className={system ? 'hz-audit-who hz-audit-who--system' : 'hz-audit-who'}>
      <span className="hz-audit-who__name">{system ? 'سامانه' : (entry.actorNameFa ?? 'بدون نام ثبت‌شده')}</span>
      <span className="hz-audit-who__role">{system ? 'کنش خودکار' : role}</span>
    </div>
  );
}

const verb = (entry: AuditEntry) => auditVerbFa(entry.action);

/**
 * DS *AuditRow* as a table — `/admin/audit` and one setting's history share it
 * (CMPA1-025). Below 1024 the action column folds into the subject; below 768
 * the rows are cards. `subject={false}` when the whole page is about one record.
 */
export function AuditTable({
  entries,
  rowTestId,
  subject = true,
}: {
  entries: readonly AuditEntry[];
  rowTestId?: (entry: AuditEntry) => string;
  subject?: boolean;
}) {
  const columns: DataColumn<AuditEntry>[] = [
    {
      key: 'when',
      header: 'زمان',
      lead: !subject,
      cell: (entry) => (
        <div className="hz-audit-when">
          <span>{DATE.format(entry.occurredAt)}</span>
          <span className="hz-audit-when__time">{TIME.format(entry.occurredAt)}</span>
        </div>
      ),
    },
    { key: 'who', header: 'انجام‌دهنده', cell: (entry) => <Who entry={entry} /> },
    ...(subject
      ? ([
          {
            key: 'action',
            header: 'کنش',
            hideBelow: 'lg',
            cell: (entry) => (
              <div className="hz-audit-target" data-testid="audit-action">
                {verb(entry) ? <span>{verb(entry)}</span> : null}
                <bdi className="hz-audit-target__key [overflow-wrap:anywhere]" dir="ltr">
                  {entry.action}
                </bdi>
              </div>
            ),
          },
          {
            key: 'target',
            header: 'موضوع',
            lead: true,
            cell: (entry) => {
              const href = targetHref(entry);
              const setting = entry.targetType === 'PRODUCT_SETTING' ? SETTING_BY_KEY.get(entry.targetId)?.labelFa : undefined;
              const name = setting ?? auditTargetFa(entry.targetType) ?? <bdi dir="ltr">{entry.targetType}</bdi>;
              return (
                <div className="hz-audit-target">
                  {href ? (
                    <Link className="hz-audit-target__name" href={href}>
                      {name}
                    </Link>
                  ) : (
                    <span className="hz-audit-target__name">{name}</span>
                  )}
                  <bdi className="hz-audit-target__key [overflow-wrap:anywhere]" dir="ltr">
                    {entry.targetId}
                  </bdi>
                  {entry.targetVersion !== null ? (
                    <span className="hz-audit-target__meta">{'نسخه ' + entry.targetVersion.toLocaleString('fa-IR')}</span>
                  ) : null}
                  <span className="hz-audit-target__meta max-md:hidden lg:hidden">{verb(entry) ?? <bdi dir="ltr">{entry.action}</bdi>}</span>
                </div>
              );
            },
          },
        ] satisfies DataColumn<AuditEntry>[])
      : []),
    { key: 'change', header: 'قبل ← بعد', cell: (entry) => <Change entry={entry} /> },
    {
      key: 'reason',
      header: 'دلیل',
      cell: (entry) =>
        entry.reason ? (
          <p className="hz-audit-reason">{entry.reason}</p>
        ) : (
          <p className="hz-audit-reason hz-audit-reason--none">{entry.actorType === 'SYSTEM' ? '— خودکار' : '— بدون دلیل ثبت‌شده'}</p>
        ),
    },
  ];
  return (
    <DataTable
      label="تاریخچه تغییرات، تازه‌ترین در بالا"
      rows={entries}
      rowKey={(entry) => entry.id}
      rowTestId={rowTestId}
      rowClassName="hz-audit-row"
      columns={columns}
    />
  );
}
