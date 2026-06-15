import type { AudioSlot, ThemeConfig } from './types';

export class ThemeAudio {
  private unlocked = false;
  private readonly elements = new Map<AudioSlot, HTMLAudioElement>();

  unlock(): void {
    this.unlocked = true;
  }

  setSlot(slot: AudioSlot, url: string, volume: number): void {
    const audio = new Audio(url);
    audio.preload = 'auto';
    audio.volume = volume;
    this.elements.set(slot, audio);
  }

  syncVolumes(theme: ThemeConfig): void {
    for (const [slot, audio] of this.elements) {
      audio.volume = theme.audio[slot].volume;
    }
  }

  play(slot: AudioSlot): void {
    if (!this.unlocked) {
      return;
    }

    const audio = this.elements.get(slot);
    if (!audio) {
      return;
    }

    audio.currentTime = 0;
    void audio.play().catch(() => undefined);
  }
}

