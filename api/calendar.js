// GET /api/calendar?username=someone&year=2026
// Runs as a Vercel function online, and inside the Vite dev server locally (see vite.config.js).
// Browsers can't call LeetCode directly, so this fetches one user's calendar for them.

const QUERY = `
  query userProfileCalendar($username: String!, $year: Int) {
    matchedUser(username: $username) {
      username
      userCalendar(year: $year) {
        activeYears
        submissionCalendar
      }
    }
  }
`

// Vercel's CDN keeps answers for a while, which spares LeetCode and speeds up repeat visits.
function reply(status, body, cacheSeconds = 0) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": cacheSeconds
        ? `public, max-age=0, s-maxage=${cacheSeconds}, stale-while-revalidate=${cacheSeconds}`
        : "no-store",
    },
  })
}

export async function GET(request) {
  const params = new URL(request.url).searchParams
  const username = params.get("username") ?? ""
  const year = Number(params.get("year"))

  if (!/^[\w.-]{1,50}$/.test(username)) {
    return reply(400, { error: "That doesn't look like a LeetCode ID." })
  }
  if (!Number.isInteger(year) || year < 2010 || year > new Date().getUTCFullYear() + 1) {
    return reply(400, { error: "That year isn't valid." })
  }

  let body
  try {
    const res = await fetch("https://leetcode.com/graphql", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: QUERY, variables: { username, year } }),
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) throw new Error(`LeetCode answered ${res.status}`)
    body = await res.json()
  } catch (error) {
    console.error("LeetCode request failed:", error)
    return reply(502, { error: "LeetCode didn't answer properly. Try again in a minute." })
  }

  const user = body.data?.matchedUser
  if (!user) {
    // LeetCode reports unknown users as an error alongside a null matchedUser.
    const message = body.errors?.[0]?.message
    if (!message || /does not exist/i.test(message)) {
      return reply(404, { error: `No LeetCode user called "${username}".` }, 60)
    }
    console.error("LeetCode error:", message)
    return reply(502, { error: "LeetCode had a problem with that request. Try again in a minute." })
  }
  if (!user.userCalendar) {
    return reply(404, { error: `No submission calendar is available for "${username}".` }, 60)
  }

  return reply(
    200,
    {
      username: user.username,
      year,
      activeYears: user.userCalendar.activeYears ?? [],
      // Unix seconds at UTC midnight -> submissions. Days without any are absent.
      calendar: JSON.parse(user.userCalendar.submissionCalendar || "{}"),
    },
    600,
  )
}
