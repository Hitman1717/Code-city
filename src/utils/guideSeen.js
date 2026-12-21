const SEEN = "code-city-guide-seen"

// Storage can be blocked, in which case the guide simply shows again.
export function guideSeen() {
  try {
    return localStorage.getItem(SEEN) === "yes"
  } catch {
    return false
  }
}

export function markGuideSeen() {
  try {
    localStorage.setItem(SEEN, "yes")
  } catch {
    // Nothing to do.
  }
}
