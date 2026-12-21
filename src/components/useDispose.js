import { useEffect } from "react"

const doomed = new Map()

// Frees a geometry's GPU memory after the component stops using it.
// The delay matters: React can unmount and remount a component at once (Strict Mode does so
// on purpose), and three.js draws nothing for a geometry that was disposed and then reused.
export function useDispose(geometry) {
  useEffect(() => {
    clearTimeout(doomed.get(geometry))
    doomed.delete(geometry)
    return () => {
      const timer = setTimeout(() => {
        doomed.delete(geometry)
        geometry.dispose()
      }, 1000)
      doomed.set(geometry, timer)
    }
  }, [geometry])
}
