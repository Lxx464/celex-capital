/**
 * Which exchange is open at a moment, in the exchange's own time zone, so
 * daylight saving (which starts and ends on different days in Europe and the
 * US) is right all year. Trading holidays and the short days before US
 * holidays follow the exchanges' standing rules, so no yearly list has to be
 * kept up. One-off closures (a day of national mourning) are not known.
 */
const zoned = new Map();
function clock(now, timeZone) {
  if (!zoned.has(timeZone)) {
    zoned.set(timeZone, new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }));
  }
  const p = Object.fromEntries(zoned.get(timeZone).formatToParts(now).map(x => [x.type, Number(x.value)]));
  const date = day(p.year, p.month, p.day);
  return { year: p.year, date, weekend: [0, 6].includes(date.getUTCDay()), min: p.hour * 60 + p.minute };
}

// Calendar days as UTC midnights, so no local time zone interferes.
const day = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
const plus = (date, n) => new Date(date.getTime() + n * 86400000);
const same = date => other => other.getTime() === date.getTime();

/** Easter Sunday (Gregorian calendar, anonymous algorithm). */
export function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return day(y, Math.floor(n / 31), (n % 31) + 1);
}

/** The nth given weekday of a month (0 = Sunday). */
const nth = (y, m, weekday, n) => day(y, m, 1 + ((weekday - day(y, m, 1).getUTCDay() + 7) % 7) + (n - 1) * 7);
/** US rule: a holiday on Saturday is kept on Friday, one on Sunday on Monday. */
const observed = date => plus(date, { 6: -1, 0: 1 }[date.getUTCDay()] || 0);

const xetraHolidays = y => [
  day(y, 1, 1), plus(easter(y), -2), plus(easter(y), 1), day(y, 5, 1),
  day(y, 12, 24), day(y, 12, 25), day(y, 12, 26), day(y, 12, 31),
];

const nyseHolidays = y => [
  // New Year's Day on a Saturday is not made up for on the Friday before.
  day(y, 1, 1).getUTCDay() === 6 ? day(y, 1, 1) : observed(day(y, 1, 1)),
  nth(y, 1, 1, 3), nth(y, 2, 1, 3), plus(easter(y), -2),
  plus(nth(y, 6, 1, 1), -7),   // Memorial Day: the last Monday in May
  observed(day(y, 6, 19)), observed(day(y, 7, 4)), nth(y, 9, 1, 1), nth(y, 11, 4, 4), observed(day(y, 12, 25)),
];

/** NYSE closes at 1 p.m. on these days, unless they are holidays or weekends themselves. */
const nyseShortDays = y => [day(y, 7, 3), plus(nth(y, 11, 4, 4), 1), day(y, 12, 24)];

export function marketHours(now = new Date()) {
  const de = clock(now, 'Europe/Berlin'), us = clock(now, 'America/New_York');
  const deHoliday = xetraHolidays(de.year).some(same(de.date)), usHoliday = nyseHolidays(us.year).some(same(us.date));
  const nyseClose = nyseShortDays(us.year).some(same(us.date)) ? 13 * 60 : 16 * 60;
  const within = (c, holiday, from, to) => !c.weekend && !holiday && c.min >= from && c.min < to;
  return {
    weekend: de.weekend && us.weekend,
    holiday: deHoliday && usHoliday,
    xetra: within(de, deHoliday, 9 * 60, 17 * 60 + 30),
    nyse: within(us, usHoliday, 9 * 60 + 30, nyseClose),
    usPre: within(us, usHoliday, 8 * 60, 9 * 60 + 30),
  };
}
