"use client";

// Web Audio tones (no asset files needed) + Browser Notification
// States: completed / error (FAILED, NEEDS_REVIEW, CANCELLED) / progress (optional)

let audioCtx: AudioContext | null = null;
function ctx() {
  if (typeof window === "undefined") return null;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  } catch { return null; }
}

function tone(freq: number, dur: number, type: OscillatorType = "sine", gain = 0.18, at = 0) {
  const c = ctx(); if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.value = gain;
  o.connect(g).connect(c.destination);
  const t = c.currentTime + at;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.start(t); o.stop(t + dur);
}

// Pleasant sounds via Web Audio
export function playCompleted() {
  // major arpeggio up: C5 E5 G5 C6
  tone(523.25, 0.22, "sine", 0.2, 0);
  tone(659.25, 0.22, "sine", 0.18, 0.12);
  tone(783.99, 0.22, "sine", 0.18, 0.24);
  tone(1046.5, 0.4, "sine", 0.22, 0.36);
}

export function playError() {
  // two low buzzes
  tone(220, 0.35, "square", 0.12, 0);
  tone(196, 0.5, "square", 0.14, 0.22);
  tone(220, 0.3, "triangle", 0.12, 0.5);
}

export function playPaused() {
  tone(440, 0.18, "sine", 0.14, 0);
  tone(349.23, 0.3, "sine", 0.12, 0.14);
}

export function playCancelled() {
  tone(349.23, 0.2, "triangle", 0.12, 0);
  tone(293.66, 0.35, "triangle", 0.1, 0.16);
}

let notifPermChecked = false;
export async function ensureNotificationPermission(): Promise<NotificationPermission | null> {
  if (typeof window === "undefined" || !("Notification" in window)) return null;
  if (Notification.permission === "granted" || Notification.permission === "denied") return Notification.permission;
  if (notifPermChecked) return Notification.permission;
  notifPermChecked = true;
  try { return await Notification.requestPermission(); } catch { return Notification.permission; }
}

export function notify(title: string, body: string, tag = "srt-translation") {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  // don't spam if tab is visible and focused? still show but silently
  try {
    const n = new Notification(title, { body, tag, icon: undefined });
    // auto close after 6s
    setTimeout(() => n.close(), 6000);
    n.onclick = () => { try { window.focus(); n.close(); } catch {} };
  } catch {}
}

// Combined helper
export function notifyWithSound(
  kind: "completed" | "error" | "paused" | "cancelled",
  title: string,
  body: string
) {
  try {
    if (kind === "completed") playCompleted();
    else if (kind === "error") playError();
    else if (kind === "paused") playPaused();
    else if (kind === "cancelled") playCancelled();
  } catch {}
  notify(title, body, kind);
}
