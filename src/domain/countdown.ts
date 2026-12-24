/** Day countdowns in Asia/Tehran calendar days (DS *Countdown*). */
const TZ = 'Asia/Tehran';
const dayKey = (date: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(date); // YYYY-MM-DD
const dayNumber = (date: Date) => Date.parse(dayKey(date) + 'T00:00:00Z') / 86_400_000;
const dateFa = (date: Date) => new Intl.DateTimeFormat('fa-IR-u-ca-persian', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' }).format(date);
const timeFa = (date: Date) => new Intl.DateTimeFormat('fa-IR', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(date);
const fa = (n: number) => n.toLocaleString('fa-IR');

/** What a day countdown says at `now`: Tehran calendar days, never «۰ روز مانده». */
export function countdownText(deadline: Date, now: Date = new Date()): { value: string; date: string; tone: 'run' | 'soon' | 'over' } {
  const days = dayNumber(deadline) - dayNumber(now);
  if (deadline.getTime() <= now.getTime()) {
    const late = dayNumber(now) - dayNumber(deadline);
    return { value: late === 0 ? 'امروز گذشت' : fa(late) + ' روز گذشته', date: 'مهلت ' + dateFa(deadline), tone: 'over' };
  }
  if (days === 0) return { value: 'امروز', date: 'تا ' + timeFa(deadline), tone: 'soon' };
  return { value: fa(days) + ' روز مانده', date: 'تا ' + dateFa(deadline), tone: days <= 3 ? 'soon' : 'run' };
}
