import { Injectable, signal } from '@angular/core';
import type { Entry } from '../../domain';

export type QuickAddTab = 'meal' | 'weight';

const PROMPTED_KEY = 'kal.weighInPrompted';

function loadPrompted(): string | null {
  try {
    return localStorage.getItem(PROMPTED_KEY);
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class QuickAddService {
  readonly tab = signal<QuickAddTab | null>(null);
  readonly editing = signal<Entry | null>(null);
  /** §22: the weight sheet opened by itself as the daily weigh-in prompt. */
  readonly auto = signal(false);
  /** The last date the weigh-in prompt opened: once a day on this device, also across app restarts. */
  readonly promptedFor = signal<string | null>(loadPrompted());

  prompt(date: string): void {
    this.promptedFor.set(date);
    try {
      localStorage.setItem(PROMPTED_KEY, date);
    } catch {
      // Without storage the prompt is once per app load.
    }
    this.editing.set(null);
    this.auto.set(true);
    this.tab.set('weight');
  }

  open(tab: QuickAddTab = 'meal'): void {
    this.auto.set(false);
    this.editing.set(null);
    this.tab.set(tab);
  }

  edit(entry: Entry): void {
    this.auto.set(false);
    this.editing.set(entry);
    this.tab.set('meal');
  }

  close(): void {
    this.auto.set(false);
    this.tab.set(null);
    this.editing.set(null);
  }
}
