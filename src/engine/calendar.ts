// The calendar every job runs on. Day 1 is 1 January. No leap years.
export const MONTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
export const dayOf = (month: number, date: number) => MONTHS.slice(0, month - 1).reduce((a, b) => a + b, 0) + date;
export function dateOf(day: number) {
  let d = Math.floor(day), year = 0;
  while (d > 365) { d -= 365; year++; }
  let m = 0;
  while (d > MONTHS[m]) d -= MONTHS[m++];
  return { month: m + 1, date: d, year };
}
/** The first time this date comes round after a day, then some years on. */
export const dateAfter = (month: number, date: number, day: number, years = 0) => { let d = dayOf(month, date); while (d <= day) d += 365; return d + years * 365; };
/** A monthly average, read off for one day of the year. `months` is January to December. */
export function monthly(months: number[], day: number) {
  const { month, date } = dateOf(day), at = month - 1 + (date - .5) / MONTHS[month - 1] - .5;
  const i = Math.floor(at), f = at - i;
  return months[(i + 12) % 12] * (1 - f) + months[(i + 13) % 12] * f;
}
