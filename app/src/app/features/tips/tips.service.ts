import { computed, inject, Injectable } from '@angular/core';
import { KalState } from '../../core/kal-state';
import { KalRepository } from '../../core/repository';
import { Toast } from '../../core/toast';
import { toggleStar } from '../../domain';

@Injectable({ providedIn: 'root' })
export class TipsService {
  private readonly state = inject(KalState);
  private readonly repo = inject(KalRepository);
  private readonly toast = inject(Toast);

  readonly starred = computed(() => this.state.tipState()?.starred ?? []);

  toggleStar(id: string): void {
    const tips = this.state.tipState();
    const uid = this.state.uid();
    if (!tips || !uid) return;
    const next = toggleStar(tips, id);
    this.state.tipState.set(next);
    this.repo.saveTipState(uid, next).catch(() => this.toast.show('השמירה נכשלה'));
  }
}
