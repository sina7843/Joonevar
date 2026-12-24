/**
 * Jalali ↔ Gregorian conversion (the arithmetic of jalaali-js, Borkowski's
 * algorithm), for date fields that speak the Persian calendar while the
 * product stores civil ISO dates.
 */
const BREAKS = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];

const div = (a: number, b: number) => ~~(a / b);
const mod = (a: number, b: number) => a - ~~(a / b) * b;

function jalCal(jy: number) {
  const bl = BREAKS.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = BREAKS[0]!;
  let jump = 0;
  for (let i = 1; i < bl; i += 1) {
    const jm = BREAKS[i]!;
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  let n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  let leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return { leap, gy, march };
}

function g2d(gy: number, gm: number, gd: number) {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn: number) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}

function j2d(jy: number, jm: number, jd: number) {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

function d2j(jdn: number) {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f;
  if (k >= 0) {
    if (k <= 185) return { jy, jm: 1 + div(k, 31), jd: mod(k, 31) + 1 };
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  return { jy, jm: 7 + div(k, 30), jd: mod(k, 30) + 1 };
}

export function jalaliMonthLength(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return jalCal(jy).leap === 0 ? 30 : 29;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** «1405-07-01» (Jalali) → «2026-09-23» (ISO); null when not a real date. */
export function jalaliToIso(jy: number, jm: number, jd: number): string | null {
  if (!Number.isInteger(jy) || jm < 1 || jm > 12 || jd < 1 || jd > jalaliMonthLength(jy, jm)) return null;
  const { gy, gm, gd } = d2g(j2d(jy, jm, jd));
  return gy + '-' + pad(gm) + '-' + pad(gd);
}

/** «2026-09-23» → { jy: 1405, jm: 7, jd: 1 }. */
export function isoToJalali(iso: string): { jy: number; jm: number; jd: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const { jy, jm, jd } = d2j(g2d(Number(m[1]), Number(m[2]), Number(m[3])));
  return { jy, jm, jd };
}

const toLatin = (value: string) =>
  value.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

/**
 * What a person typed into a date field → ISO. Accepts a Jalali date
 * («۱۴۰۵/۷/۱», «1405-07-01») or, for autofill and old links, an ISO Gregorian
 * date (a year from 1700 on is read as Gregorian).
 */
export function parseDateInput(raw: string): string | null {
  const parts = toLatin(raw).trim().split(/[\/\-.\s]+/).filter(Boolean).map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isInteger(n))) return null;
  const [y, m, d] = parts as [number, number, number];
  if (y >= 1700) {
    const iso = y + '-' + pad(m) + '-' + pad(d);
    const date = new Date(iso + 'T00:00:00Z');
    return Number.isNaN(date.getTime()) || date.getUTCDate() !== d ? null : iso;
  }
  return jalaliToIso(y, m, d);
}

/** ISO → «۱۴۰۵/۰۷/۰۱». */
export function formatJalaliInput(iso: string): string {
  const j = isoToJalali(iso);
  if (!j) return '';
  return (j.jy + '/' + pad(j.jm) + '/' + pad(j.jd)).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]!);
}
