export type SoundEffect = "move" | "ai" | "win" | "loss" | "draw";

const frequencies: Record<SoundEffect, number[]> = {
  move: [420],
  ai: [280],
  win: [523, 659, 784],
  loss: [240, 190],
  draw: [330, 392],
};

export function playSound(effect: SoundEffect, enabled: boolean, volume: number) {
  if (!enabled || typeof window === "undefined") return;
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) return;

  const context = new AudioContextConstructor();
  const now = context.currentTime;
  frequencies[effect].forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = effect === "loss" ? "sine" : "triangle";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime((volume / 100) * 0.035, now + index * 0.075);
    gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.075 + 0.13);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(now + index * 0.075);
    oscillator.stop(now + index * 0.075 + 0.14);
  });
}

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}
