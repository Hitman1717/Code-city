async function fetchCalendar(username, year) {
  let res
  try {
    res = await fetch(`/api/calendar?${new URLSearchParams({ username, year })}`)
  } catch {
    throw new Error("Can't reach the server. Check your connection and try again.")
  }

  const body = await res.json().catch(() => null)
  if (!res.ok || !body) {
    throw new Error(body?.error ?? "Something went wrong on the server. Try again in a minute.")
  }
  return body
}

// With no year given, uses this year, or the user's latest active year if this one is empty.
export async function getLeetCodeYear(username, year) {
  if (year) return fetchCalendar(username, year)

  const current = await fetchCalendar(username, new Date().getUTCFullYear())
  const latest = Math.max(0, ...current.activeYears)
  if (Object.keys(current.calendar).length || !latest || latest === current.year) {
    return current
  }
  return fetchCalendar(username, latest)
}
