import { mulberry32 } from "./random"

// Turns LeetCode's sparse calendar into 12 months, each with one entry per real day.
export function buildMonths(calendar, year) {
  const months = Array.from({ length: 12 }, (_, m) =>
    // Day 0 of the next month is the last day of this one, so leap years work.
    Array(new Date(Date.UTC(year, m + 1, 0)).getUTCDate()).fill(0),
  )

  for (const [timestamp, count] of Object.entries(calendar)) {
    // Must be read as UTC: local time would shift days for anyone west of Greenwich.
    const date = new Date(Number(timestamp) * 1000)
    if (date.getUTCFullYear() !== year) continue
    months[date.getUTCMonth()][date.getUTCDate() - 1] += count
  }

  return months
}

// Quarter (0-3) holding the most recent submission.
export function latestActiveQuarter(months) {
  const month = months.findLastIndex((days) => days.some((n) => n > 0))
  return month < 0 ? 0 : Math.floor(month / 3)
}

export function yearStats(months) {
  const days = months.flat()
  let streak = 0
  let longest = 0
  for (const count of days) {
    streak = count ? streak + 1 : 0
    longest = Math.max(longest, streak)
  }
  return {
    total: days.reduce((sum, n) => sum + n, 0),
    active: days.filter((n) => n > 0).length,
    longest,
    best: Math.max(0, ...days),
  }
}

// An invented year for the city behind the start screen.
export function sampleMonths(year) {
  const rand = mulberry32(8)
  return buildMonths({}, year).map((days) => days.map(() => (rand() < 0.2 ? 0 : Math.ceil(rand() ** 2.4 * 17))))
}
