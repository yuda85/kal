import { Injectable, signal } from '@angular/core';
import type { Entry } from '../../domain';

export type QuickAddTab = 'meal' | 'weight';

@Injectable({ providedIn: 'root' })
export class QuickAddService {
  readonly tab = signal<QuickAddTab | null>(null);
  readonly editing = signal<Entry | null>(null);
  /** §22: the weight sheet opened by itself as the daily weigh-in prompt. */
  readonly auto = signal(false);
  /** The date the owner set the weigh-in prompt aside for in this app session. */
  readonly dismissedFor = signal<string | null>(null);
  private promptDate: string | null = null;

  constructor() {
    // Like the check-in: "not now" lasts until the app is opened again.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') this.dismissedFor.set(null);
    });
  }

  prompt(date: string): void {
    this.promptDate = date;
    this.editing.set(null);
    this.auto.set(true);
    this.tab.set('weight');
  }

  open(tab: QuickAddTab = 'meal'): void {
    this.endPrompt();
    this.editing.set(null);
    this.tab.set(tab);
  }

  edit(entry: Entry): void {
    this.endPrompt();
    this.editing.set(entry);
    this.tab.set('meal');
  }

  close(): void {
    this.endPrompt();
    this.tab.set(null);
    this.editing.set(null);
  }

  private endPrompt(): void {
    if (this.auto()) this.dismissedFor.set(this.promptDate);
    this.auto.set(false);
  }
}
