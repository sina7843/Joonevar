/**
 * DS *Divider* (`.hz-divider`, CMPA2-015). A real separation between areas:
 * `subtle` inside a card, `vertical` between toolbar groups or meta items
 * (instead of «·» beside numbers), `label` for «یا» and `labelStart` for a form
 * sub-section («اطلاعات تکمیلی (اختیاری)»). Decorative by default (no role);
 * a labelled one is a separator with its text.
 */
export function Divider({
  subtle = false,
  vertical = false,
  label,
  labelStart = false,
}: {
  subtle?: boolean;
  vertical?: boolean;
  label?: string;
  labelStart?: boolean;
}) {
  const cls = ['hz-divider', subtle ? 'hz-divider--subtle' : '', vertical ? 'hz-divider--vertical' : '', label ? 'hz-divider--label' : '', label && labelStart ? 'hz-divider--label-start' : '']
    .filter(Boolean)
    .join(' ');
  if (label) {
    return (
      <div className={cls} role="separator" aria-label={label}>
        <span className="hz-divider__label">{label}</span>
      </div>
    );
  }
  return vertical ? <span className={cls} aria-hidden="true" /> : <hr className={cls} />;
}
