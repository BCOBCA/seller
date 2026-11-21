const listeners = new Set<() => void>();
export function onNotificationsChanged(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export function notificationsChanged() { for (const listener of listeners) listener(); }
