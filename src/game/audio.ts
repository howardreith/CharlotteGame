import { useCallback, useEffect, useRef } from "react";

class IslandAudio {
  private context: AudioContext;
  private master: GainNode;
  private ambient: GainNode;
  private swell: GainNode;
  private enabled = false;

  constructor() {
    const context = new AudioContext();
    this.context = context;
    this.master = context.createGain();
    this.master.gain.value = 0;
    this.master.connect(context.destination);
    this.ambient = context.createGain();
    this.ambient.gain.value = 0.04;
    this.ambient.connect(this.master);

    const wash = this.noise(8);
    wash.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 480;
    wash.connect(filter).connect(this.ambient);

    const tide = context.createOscillator();
    tide.frequency.value = 0.19;
    this.swell = context.createGain();
    this.swell.gain.value = 0;
    tide.connect(this.swell).connect(this.ambient.gain);
    wash.start();
    tide.start();
  }

  private noise(seconds: number) {
    const samples = Math.ceil(this.context.sampleRate * seconds);
    const buffer = this.context.createBuffer(1, samples, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let index = 0; index < samples; index += 1) {
      last = last * 0.9 + (Math.random() * 2 - 1) * 0.1;
      const seam = Math.min(1, index / 1024, (samples - index - 1) / 1024);
      data[index] = last * seam;
    }
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    return source;
  }

  wake() {
    if (this.context.state === "suspended") void this.context.resume().catch(() => {});
  }

  update(enabled: boolean, sea: boolean) {
    this.enabled = enabled;
    const now = this.context.currentTime;
    this.master.gain.setTargetAtTime(this.enabled ? 0.5 : 0, now, 0.05);
    this.ambient.gain.setTargetAtTime(sea ? 0.55 : 0.1, now, 0.25);
    this.swell.gain.setTargetAtTime(sea ? 0.23 : 0, now, 0.25);
  }

  cue(kind: "click" | "curtain") {
    if (!this.enabled || this.context.state !== "running") return;
    const duration = kind === "click" ? 0.085 : 1.35;
    const now = this.context.currentTime;
    const filter = this.context.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = kind === "click" ? 1350 : 340;
    filter.Q.value = kind === "click" ? 2.8 : 0.7;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(kind === "click" ? 0.62 : 0.44, now + duration * 0.16);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    const cloth = this.noise(duration);
    cloth.connect(filter).connect(gain).connect(this.master);
    cloth.onended = () => { cloth.disconnect(); filter.disconnect(); gain.disconnect(); };
    cloth.start();
  }

  close() {
    void this.context.close().catch(() => {});
  }
}

export function useIslandAudio(enabled: boolean, sea: boolean) {
  const audio = useRef<IslandAudio | null>(null);
  const begin = useCallback(() => {
    try {
      audio.current ??= new IslandAudio();
      audio.current.wake();
      audio.current.update(true, sea);
    } catch {
      // Sound is optional on browsers that cannot open an audio context.
    }
  }, [sea]);

  useEffect(() => {
    audio.current?.update(enabled, sea);
    if (!enabled) return;
    window.addEventListener("pointerdown", begin);
    window.addEventListener("keydown", begin);
    return () => {
      window.removeEventListener("pointerdown", begin);
      window.removeEventListener("keydown", begin);
    };
  }, [begin, enabled, sea]);

  useEffect(() => () => {
    audio.current?.close();
    audio.current = null;
  }, []);

  return { begin, cue: (kind: "click" | "curtain") => audio.current?.cue(kind) };
}
