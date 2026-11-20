const MS_PER_DAY = 86_400_000;
const DAY_LABEL_LOCALE = "en-GB";
const TODAY = "Today";
const YESTERDAY = "Yesterday";

export interface NewsDay<Row> {
  label: string;
  rows: Row[];
}

// Calendar days in the reader's timezone; rounding absorbs a DST day's 23/25 hours.
function daysBefore(now: Date, then: Date): number {
  const startOf = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  return Math.round((startOf(now) - startOf(then)) / MS_PER_DAY);
}

function dayLabel(daysAgo: number, date: Date): string {
  if (daysAgo === 0) return TODAY;
  if (daysAgo === 1) return YESTERDAY;
  return date.toLocaleDateString(DAY_LABEL_LOCALE, { weekday: "long", day: "numeric", month: "long" });
}

/** One group per calendar day, newest day first, newest story first within it. */
export function groupNewsByDay<Row>(rows: Row[], publishedAtOf: (row: Row) => string, now: Date): NewsDay<Row>[] {
  const dated = rows.map((row) => ({ row, date: new Date(publishedAtOf(row)) })).sort((a, b) => b.date.getTime() - a.date.getTime());
  const days = new Map<number, { date: Date; rows: Row[] }>();
  for (const { row, date } of dated) {
    const daysAgo = daysBefore(now, date);
    const day = days.get(daysAgo) ?? { date, rows: [] };
    day.rows.push(row);
    days.set(daysAgo, day);
  }
  return [...days.entries()].map(([daysAgo, day]) => ({ label: dayLabel(daysAgo, day.date), rows: day.rows }));
}
