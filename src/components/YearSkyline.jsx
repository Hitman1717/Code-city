import { memo } from "react"

const HEIGHT = 34

// The whole year as a tiny skyline, one bar per day. Click a month to go there.
function YearSkyline({ months, names, quarter, onQuarter }) {
  const max = Math.max(1, ...months.flat())

  return (
    <div className="skyline">
      {months.map((days, m) => {
        const q = Math.floor(m / 3)
        const total = days.reduce((sum, n) => sum + n, 0)
        return (
          <button
            key={m}
            type="button"
            className="month"
            aria-pressed={q === quarter}
            aria-label={`${names[m]}: ${total} submissions`}
            onClick={() => onQuarter(q)}
          >
            <svg viewBox={`0 0 ${days.length * 3} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
              {days.map((count, d) => {
                // Square root, so quiet days still show next to a huge one.
                const h = count ? 4 + Math.sqrt(count / max) * (HEIGHT - 4) : 1.5
                return <rect key={d} x={d * 3} y={HEIGHT - h} width="2.3" height={h} className={count ? "on" : ""} />
              })}
            </svg>
            <span>{names[m].slice(0, 3)}</span>
          </button>
        )
      })}
    </div>
  )
}

export default memo(YearSkyline)
