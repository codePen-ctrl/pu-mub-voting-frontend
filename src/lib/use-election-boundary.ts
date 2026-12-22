import { useEffect, useEffectEvent } from "react"
import type { StudentVotingRoom } from "@/api/student-voting-api"

// The server is authoritative. Refresh only at the next scheduled boundary
// (with a little jitter to avoid hundreds of simultaneous requests).
export function useElectionBoundary(
  rooms: StudentVotingRoom[],
  onBoundary: () => void | Promise<void>,
) {
  const refresh = useEffectEvent(onBoundary)
  useEffect(() => {
    const now = Date.now()
    const times = rooms.flatMap(room => [
      room.status === "UPCOMING" && room.starts_at ? Date.parse(room.starts_at) : NaN,
      (room.status === "UPCOMING" || room.status === "PUBLISHED") && room.ends_at ? Date.parse(room.ends_at) : NaN,
    ]).filter(time => Number.isFinite(time) && time > now)
    if (!times.length) return
    const next = Math.min(...times)
    let handled = false
    let timer: ReturnType<typeof setTimeout>
    const handle = () => {
      if (handled) return
      if (Date.now() < next) {
        timer = setTimeout(handle, Math.min(next - Date.now() + 1000, 2147483647))
        return
      }
      handled = true
      void refresh()
    }
    timer = setTimeout(handle, Math.min(next - now + 1000 + Math.random() * 1500, 2147483647))
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() >= next) {
        clearTimeout(timer)
        handle()
      }
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      clearTimeout(timer)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [rooms])
}
