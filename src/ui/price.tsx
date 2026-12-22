/**
 * DS *PriceDisplay* (`.hz-price`, CMPB-055): an integer تومان amount in Persian
 * digits with «تومان», optionally «از» before it and a mode after it («قابل
 * مذاکره»). A missing amount says so in words (`unsetFa`), never «۰».
 */
export function Price({
  toman,
  from = false,
  modeFa,
  unsetFa = 'تعیین‌نشده',
  size = 'md',
  testId,
}: {
  toman: bigint | number | null | undefined;
  from?: boolean;
  modeFa?: string;
  unsetFa?: string;
  size?: 'sm' | 'md' | 'lg';
  testId?: string;
}) {
  const cls = 'hz-price' + (size === 'md' ? '' : ' hz-price--' + size);
  if (toman === null || toman === undefined) {
    return (
      <div className={cls + ' hz-price--unset'} data-testid={testId}>
        <span className="hz-price__amount">{unsetFa}</span>
      </div>
    );
  }
  return (
    <div className={cls} data-testid={testId}>
      {from ? <span className="hz-price__from">از</span> : null}
      {from ? ' ' : null}
      <span className="hz-price__amount">{toman.toLocaleString('fa-IR')}</span> <span className="hz-price__unit">تومان</span>
      {modeFa ? (
        <>
          {' '}
          <span className="hz-price__mode">{modeFa}</span>
        </>
      ) : null}
    </div>
  );
}
