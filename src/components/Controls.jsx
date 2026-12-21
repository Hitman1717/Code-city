import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Loader2 } from "lucide-react"
import { useState } from "react"
import { held } from "./drive"

// Accepts a plain ID or a pasted profile link.
function parseUsername(input) {
  const link = input.match(/leetcode\.com\/(?:u\/)?([^/?#\s]+)/i)
  return (link ? link[1] : input).trim()
}

export function UserForm({ initial = "", placeholder, busy, label, onUser }) {
  const [value, setValue] = useState(initial)
  return (
    <form
      className="user-form"
      onSubmit={(e) => {
        e.preventDefault()
        const username = parseUsername(value)
        if (username) onUser(username)
      }}
    >
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        aria-label="LeetCode ID"
        autoComplete="off"
        spellCheck={false}
      />
      <button type="submit" className="primary" disabled={busy || !value.trim()} aria-label={label ?? "Build city"}>
        {label && <span>{label}</span>}
        {busy ? <Loader2 className="spin" size={18} /> : <ArrowRight size={18} />}
      </button>
    </form>
  )
}

// A row of icon buttons where one is active. options: [{ id, label, icon }]
export function IconSwitch({ label, options, value, onChange }) {
  return (
    <div className="switch panel" role="group" aria-label={label}>
      {options.map((option) => {
        const Icon = option.icon
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={option.id === value}
            aria-label={option.label}
            title={option.label}
            onClick={() => onChange(option.id)}
          >
            <Icon size={18} />
          </button>
        )
      })}
    </div>
  )
}

const PADS = [
  ["left", <ChevronLeft key="icon" size={28} />, "Steer left"],
  ["right", <ChevronRight key="icon" size={28} />, "Steer right"],
  ["down", <ChevronDown key="icon" size={28} />, "Brake and reverse"],
  ["up", <ChevronUp key="icon" size={28} />, "Accelerate"],
]

// On-screen driving controls, shown on touch devices only.
export function TouchPads() {
  return (
    <div className="pads">
      {PADS.map(([key, icon, name]) => (
        <button
          key={key}
          type="button"
          className={`panel pad-${key}`}
          aria-label={name}
          onPointerDown={() => held.add(key)}
          onPointerUp={() => held.delete(key)}
          onPointerLeave={() => held.delete(key)}
          onPointerCancel={() => held.delete(key)}
          onContextMenu={(e) => e.preventDefault()}
        >
          {icon}
        </button>
      ))}
    </div>
  )
}
