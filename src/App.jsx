import { useCallback, useEffect, useMemo, useState } from "react"
import {
  Bomb, CarFront, CircleQuestionMark, CloudRain, Flower2, Leaf, Moon, Motorbike, RotateCcw, Snowflake, Sparkles, Sun, Sunset, TentTree, Waves, X,
} from "lucide-react"
import City from "./components/City"
import { IconSwitch, TouchPads, UserForm } from "./components/Controls"
import GitHubLink from "./components/GitHubLink"
import Guide from "./components/Guide"
import YearSkyline from "./components/YearSkyline"
import { getLeetCodeYear } from "./api/leetcode"
import { buildMonths, latestActiveQuarter, sampleMonths, yearStats } from "./utils/calendar"
import { CLIMATES, QUARTER_CLIMATES } from "./utils/climates"
import { guideSeen } from "./utils/guideSeen"
import "./App.css"

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]

const CLIMATE_OPTIONS = [
  { id: "auto", label: "Match the season", icon: Sparkles },
  { id: "spring", label: "Spring", icon: Flower2 },
  { id: "summer", label: "Summer", icon: TentTree },
  { id: "rainy", label: "Rainy", icon: CloudRain },
  { id: "autumn", label: "Autumn", icon: Leaf },
  { id: "winter", label: "Winter", icon: Snowflake },
]

const TIME_OPTIONS = [
  { id: "day", label: "Day", icon: Sun },
  { id: "sunset", label: "Sunset", icon: Sunset },
  { id: "night", label: "Night", icon: Moon },
]

const VEHICLE_OPTIONS = [
  { id: "car", label: "Car", icon: CarFront },
  { id: "bike", label: "Bike", icon: Motorbike },
  { id: "jetski", label: "Jet ski", icon: Waves },
]

const NO_RUINS = new Set()

const SAMPLE = { username: "", year: 2025, months: sampleMonths(2025), activeYears: [] }

const plural = (n, word) => `${n.toLocaleString()} ${word}${n === 1 ? "" : "s"}`

function userFromUrl() {
  return new URLSearchParams(window.location.search).get("user")?.trim() ?? ""
}

export default function App() {
  // A null year lets the API layer choose the latest active one.
  const [request, setRequest] = useState(() => ({ username: userFromUrl(), year: null }))
  const [result, setResult] = useState({ request: null, error: "" })
  const [profile, setProfile] = useState(null)
  const [quarter, setQuarter] = useState(1)
  const [climateChoice, setClimateChoice] = useState("auto")
  const [time, setTime] = useState("day")
  const [driving, setDriving] = useState(false)
  const [place, setPlace] = useState(null)
  const [vehicle, setVehicle] = useState("car")
  const [wrecking, setWrecking] = useState(false)
  const [guideOpen, setGuideOpen] = useState(() => !guideSeen())
  const [rebuilds, setRebuilds] = useState(0)
  // Destroyed plot ids, remembered with the city they belong to.
  const [damage, setDamage] = useState({ cityKey: "", ruins: NO_RUINS })

  function openUser(username) {
    window.history.pushState(null, "", `?user=${encodeURIComponent(username)}`)
    // A new object each time, so submitting the same name again retries.
    setRequest({ username, year: null })
  }

  useEffect(() => {
    const onBack = () => {
      setDriving(false)
      setRequest({ username: userFromUrl(), year: null })
    }
    window.addEventListener("popstate", onBack)
    return () => window.removeEventListener("popstate", onBack)
  }, [])

  useEffect(() => {
    if (!request.username) return
    let stale = false
    getLeetCodeYear(request.username, request.year).then(
      ({ calendar, ...data }) => {
        if (stale) return
        const months = buildMonths(calendar, data.year)
        setProfile({ ...data, months })
        setQuarter(latestActiveQuarter(months))
        setResult({ request, error: "" })
      },
      (err) => {
        if (!stale) setResult({ request, error: err.message })
      },
    )
    return () => {
      stale = true
    }
  }, [request])

  useEffect(() => {
    if (!driving && !wrecking) return
    const onKey = (e) => {
      if (e.key !== "Escape") return
      setDriving(false)
      setWrecking(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [driving, wrecking])

  const loading = Boolean(request.username) && result.request !== request
  const error = loading || !request.username ? "" : result.error
  const landing = !profile || !request.username

  const { username, year, months, activeYears } = landing ? SAMPLE : profile
  const shownQuarter = landing ? 0 : quarter
  const climate = CLIMATES[climateChoice === "auto" ? QUARTER_CLIMATES[shownQuarter] : climateChoice]
  const stats = useMemo(() => yearStats(months), [months])
  const shown = useMemo(
    () =>
      months
        .map((days, i) => ({ name: MONTH_NAMES[i], days }))
        .slice(shownQuarter * 3, shownQuarter * 3 + 3),
    [months, shownQuarter],
  )

  const cityKey = `${username}-${year}-${shownQuarter}-${rebuilds}`
  const ruins = damage.cityKey === cityKey ? damage.ruins : NO_RUINS
  const buildings = shown.reduce((sum, { days }) => sum + days.filter((n) => n > 0).length, 0)

  const destroy = useCallback(
    (id) =>
      setDamage((old) => ({ cityKey, ruins: new Set(old.cityKey === cityKey ? old.ruins : []).add(id) })),
    [cityKey],
  )

  function startDriving(e, choice) {
    // Otherwise Space, which boosts, would press this button again.
    e.currentTarget.blur()
    setVehicle(choice)
    setDriving(true)
  }

  const describe = useCallback(
    ({ id, month, day, count }) => ({
      title: new Date(Date.UTC(year, shownQuarter * 3 + month, day)).toLocaleDateString(undefined, {
        weekday: "short", day: "numeric", month: "long", timeZone: "UTC",
      }),
      detail: ruins.has(id) ? "Destroyed" : count ? plural(count, "submission") : "Day off",
    }),
    [year, shownQuarter, ruins],
  )

  const here =
    vehicle === "jetski"
      ? { title: "Out at sea", detail: "Circle the island at full speed" }
      : place
        ? describe(place)
        : { title: "Open country", detail: "Find a street to see its days" }

  return (
    <div className="app" data-time={time} data-wrecking={wrecking && !driving}>
      <City
        months={shown}
        cityKey={cityKey}
        best={stats.best}
        climate={climate}
        time={time}
        mode={landing ? "landing" : driving ? "drive" : "explore"}
        describe={describe}
        vehicle={vehicle}
        ruins={ruins}
        wrecking={wrecking && !landing}
        onPlace={setPlace}
        onDestroy={destroy}
      />

      {landing && <GitHubLink />}
      {landing && (
        <main className="landing">
          <h1>Code City</h1>
          <p>Every day you solve on LeetCode becomes a building. Every day off becomes a park.</p>
          <UserForm
            key={request.username}
            initial={request.username}
            placeholder="Your LeetCode ID"
            busy={loading}
            label="Build my city"
            onUser={openUser}
          />
          <p className="status" role="status">
            {loading ? `Fetching ${request.username}'s submissions…` : error}
          </p>
        </main>
      )}

      {!landing && !driving && (
        <>
          <header className="intro">
            <h1>{username}</h1>
            <p>
              {plural(stats.total, "submission")} on {plural(stats.active, "day")}. Longest streak{" "}
              {plural(stats.longest, "day")}, best day {stats.best}.
            </p>
          </header>

          <div className="tools">
            <div className="panel search">
              <UserForm key={username} placeholder="Visit another city" busy={loading} onUser={openUser} />
              {error && <p className="status" role="status">{error}</p>}
            </div>
            <div className="switches">
              <IconSwitch label="Climate" options={CLIMATE_OPTIONS} value={climateChoice} onChange={setClimateChoice} />
              <IconSwitch label="Time of day" options={TIME_OPTIONS} value={time} onChange={setTime} />
              <div className="switch panel">
                <button type="button" aria-label="How it works" title="How it works" onClick={() => setGuideOpen(true)}>
                  <CircleQuestionMark size={18} />
                </button>
              </div>
              <GitHubLink />
            </div>
          </div>

          <footer className="dock">
            <div className="panel year">
              <select
                value={year}
                disabled={loading}
                aria-label="Year"
                onChange={(e) => setRequest({ username, year: Number(e.target.value) })}
              >
                {[...new Set([...activeYears, year])].sort((a, b) => b - a).map((y) => <option key={y}>{y}</option>)}
              </select>
              <YearSkyline months={months} names={MONTH_NAMES} quarter={quarter} onQuarter={setQuarter} />
            </div>
            <div className="panel actions">
              <button type="button" className="primary" onClick={(e) => startDriving(e, "car")}>
                <CarFront size={20} />
                <span>Drive</span>
              </button>
              <button type="button" className="primary" onClick={(e) => startDriving(e, "bike")}>
                <Motorbike size={20} />
                <span>Ride</span>
              </button>
              <button type="button" className="primary" onClick={(e) => startDriving(e, "jetski")}>
                <Waves size={20} />
                <span>Jet ski</span>
              </button>
              <button type="button" className="danger" aria-pressed={wrecking} onClick={() => setWrecking(!wrecking)}>
                <Bomb size={20} />
                <span>Destroy</span>
              </button>
            </div>
          </footer>

          {guideOpen && <Guide onClose={() => setGuideOpen(false)} />}

          {wrecking && (
            <div className="panel wreck-bar">
              <p aria-live="polite">
                <strong>{ruins.size === 0 ? "Click a building" : `${ruins.size} of ${buildings} destroyed`}</strong>
              </p>
              <button type="button" disabled={ruins.size === 0} onClick={() => setRebuilds(rebuilds + 1)}>
                <RotateCcw size={16} />
                <span>Rebuild</span>
              </button>
            </div>
          )}
        </>
      )}

      {!landing && driving && (
        <>
          <div className="panel place" aria-live="polite">
            <strong>{here.title}</strong>
            <span>{here.detail}</span>
          </div>
          <button type="button" className="panel exit" onClick={() => setDriving(false)}>
            <X size={18} />
            <span>{vehicle === "car" ? "Leave car" : "Get off"}</span>
          </button>
          <div className="ride-tools">
            <IconSwitch label="Vehicle" options={VEHICLE_OPTIONS} value={vehicle} onChange={setVehicle} />
            {vehicle !== "jetski" && (
              <button
                type="button"
                className="panel smash"
                aria-pressed={wrecking}
                onClick={(e) => {
                  e.currentTarget.blur()
                  setWrecking(!wrecking)
                }}
              >
                <Bomb size={18} />
                <span>{!wrecking ? "Destruction" : ruins.size ? `${ruins.size} destroyed` : "Ram buildings at speed!"}</span>
              </button>
            )}
          </div>
          <p className="panel keys">
            <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrows to drive, <kbd>Shift</kbd> to go faster
          </p>
          <TouchPads />
        </>
      )}
    </div>
  )
}
