import { useEffect, useRef } from "react"
import { Bomb, Building2, CarFront, MousePointer2, Palette } from "lucide-react"
import { markGuideSeen } from "../utils/guideSeen"

const TIPS = [
  [<Building2 key="icon" size={22} aria-hidden="true" />, "Every building is a day", "More submissions make it taller. 15 or more in a day builds a giant tower, and days off become parks."],
  [<MousePointer2 key="icon" size={22} aria-hidden="true" />, "Look around", "Drag to turn, scroll to zoom, and point at a building to see its date. Pick a month in the bar below."],
  [<CarFront key="icon" size={22} aria-hidden="true" />, "Take a ride", "Choose a car, bike or jet ski and steer with WASD, the arrow keys or the on-screen buttons. Cars you hit explode, and people go to heaven or hell."],
  [<Bomb key="icon" size={22} aria-hidden="true" />, "Destroy", "Click buildings to drop meteors on them. Rebuild brings everything back."],
  [<Palette key="icon" size={22} aria-hidden="true" />, "Change the mood", "Switch the season and the time of day with the small icon buttons."],
]

export default function Guide({ onClose }) {
  const dialog = useRef(null)

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  function close() {
    markGuideSeen()
    onClose()
  }

  return (
    <dialog
      ref={dialog}
      className="guide"
      aria-labelledby="guide-title"
      onCancel={close}
      onClick={(e) => {
        // The dialog itself is only hit outside its contents, on the backdrop.
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="guide-body">
        <h2 id="guide-title">Welcome to your city</h2>
        <ul>
          {TIPS.map(([icon, title, text]) => (
            <li key={title}>
              {icon}
              <div>
                <strong>{title}</strong>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ul>
        <button type="button" className="primary" onClick={close}>Start exploring</button>
      </div>
    </dialog>
  )
}
