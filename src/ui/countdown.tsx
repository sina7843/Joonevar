import { Icon } from './icon.tsx';
import { countdownText } from '../domain/countdown.ts';

/**
 * DS *Countdown*, day format: «۱۸ روز مانده، تا ۲۸ مهر ۱۴۰۵», warning from three
 * days, error once passed, always beside the absolute Jalali date. Static text
 * computed on the server at render (no live region). No deadline → nothing.
 * The OTP resend timer (mm:ss) stays on the sign-in form.
 */
export function Countdown({ deadline, label, block = false, testId }: { deadline: Date | null | undefined; label?: string; block?: boolean; testId?: string }) {
  if (!deadline) return null;
  const { value, date, tone } = countdownText(deadline);
  const cls = ['hz-countdown', tone === 'soon' ? 'hz-countdown--soon' : tone === 'over' ? 'hz-countdown--over' : '', block ? 'hz-countdown--block' : '']
    .filter(Boolean)
    .join(' ');
  return (
    <span className={cls} data-testid={testId}>
      <Icon name={tone === 'over' ? 'warningCircle' : tone === 'soon' ? 'clock' : 'calendarBlank'} size="xs" />
      {label ? <span>{label}</span> : null}
      <span className="hz-countdown__when">
        <span className="hz-countdown__value">{value}</span>
        <time className="hz-countdown__date" dateTime={deadline.toISOString()}>
          {date}
        </time>
      </span>
    </span>
  );
}
