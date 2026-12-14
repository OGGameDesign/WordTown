// A tiny event bus, so places can say "a word was found" and quests and the HUD can listen.
type Fn = (data?: any) => void;
const subs: Record<string, Fn[]> = {};
export const on = (e: string, f: Fn) => ((subs[e] ||= []).push(f), () => (subs[e] = subs[e].filter(g => g !== f)));
export const emit = (e: string, data?: any) => (subs[e] || []).forEach(f => f(data));
