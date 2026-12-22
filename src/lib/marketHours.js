/**
 * Which exchange is open at a moment, in the exchange's own time zone, so
 * daylight saving (which starts and ends on different days in Europe and the
 * US) is right all year. Public holidays are not considered.
 */
const zoned = new Map();
function clock(now, timeZone) {
  if (!zoned.has(timeZone)) {
    zoned.set(timeZone, new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }));
  }
  const p = Object.fromEntries(zoned.get(timeZone).formatToParts(now).map(x => [x.type, x.value]));
  return { weekend: p.weekday === 'Sat' || p.weekday === 'Sun', min: Number(p.hour) * 60 + Number(p.minute) };
}

export function marketHours(now = new Date()) {
  const de = clock(now, 'Europe/Berlin'), us = clock(now, 'America/New_York');
  const within = (c, from, to) => !c.weekend && c.min >= from && c.min < to;
  return {
    weekend: de.weekend && us.weekend,
    xetra: within(de, 9 * 60, 17 * 60 + 30),
    nyse: within(us, 9 * 60 + 30, 16 * 60),
    usPre: within(us, 8 * 60, 9 * 60 + 30),
  };
}
