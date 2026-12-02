const listeners = new Map()

export const pubsub = {
  subscribe(event, callback) {
    if (!listeners.has(event)) listeners.set(event, new Set())
    listeners.get(event).add(callback)
    return () => listeners.get(event)?.delete(callback)
  },
  publish(event, payload) {
    listeners.get(event)?.forEach((callback) => callback(payload))
  },
}
