import { Component, input } from '@angular/core';
import { LucideChevronDown, LucideFootprints, LucideTrendingUp } from '@lucide/angular';
import { fmt, signed } from '../../shared/format';
import type { TargetBreakdown } from './today.logic';

/** §22: answers "why is today's target this number?" in one sentence, says what raises it, and keeps the calculation one tap away. */
@Component({
  selector: 'app-target-card',
  imports: [LucideChevronDown, LucideFootprints, LucideTrendingUp],
  template: `
    @let b = breakdown();
    <h2>למה היעד היום <span class="num">{{ fmt(b.target) }}</span>?</h2>
    <p class="lead">
      היום אתה שורף כ-<strong class="num">{{ fmt(b.burn) }}</strong> קל׳. מורידים מזה <strong class="num">{{ fmt(b.deficit) }}</strong>
      כדי לרדת {{ b.pace }}@if (b.clampSentence) {, ו{{ b.clampSentence }}}. מה שנשאר הוא היעד.
    </p>
    <div class="raise">
      <svg lucideTrendingUp [size]="18" aria-hidden="true"></svg>
      <p>
        <strong>מה מעלה את היעד:</strong> צעדים מעל <span class="num">{{ fmt(b.baseSteps) }}</span>
        (כל <span class="num">1,000</span> מוסיפים כ-<span class="num">{{ b.per1000Steps }}</span> קל׳) ואימונים.
      </p>
    </div>
    <p class="steps"><svg lucideFootprints [size]="16" aria-hidden="true"></svg><span>צעדים היום: {{ b.stepsStatus }}</span></p>
    <details>
      <summary>איך זה מחושב <svg lucideChevronDown [size]="16" aria-hidden="true"></svg></summary>
      <p class="sr-only">{{ b.summary }}</p>
      <div class="eq" [class.four]="b.clamp !== 0" aria-hidden="true">
        <div class="term"><span class="v num">{{ fmt(b.burn) }}</span><span class="l">שורף היום</span></div>
        <span class="op">−</span>
        <div class="term"><span class="v num">{{ fmt(b.deficit) }}</span><span class="l">גירעון</span></div>
        @if (b.clamp !== 0) {
          <span class="op">{{ b.clamp > 0 ? '+' : '−' }}</span>
          <div class="term"><span class="v num">{{ fmt(abs(b.clamp)) }}</span><span class="l">{{ b.clampLabel }}</span></div>
        }
        <span class="op">=</span>
        <div class="term total"><span class="v num">{{ fmt(b.target) }}</span><span class="l">יעד</span></div>
      </div>
      <div class="sub">ממה מורכבת השריפה</div>
      <dl>
        @for (l of b.lines; track $index) {
          <div class="line">
            <dt>{{ l.label }} <span class="note">· {{ l.note }}</span></dt>
            <dd class="num" [class.zero]="l.kcal === 0">{{ $first ? fmt(l.kcal) : signed(l.kcal) }}</dd>
          </div>
        }
      </dl>
    </details>
  `,
  styles: `
    :host { display: block; background: var(--card); border: 1px solid var(--border); border-radius: var(--radius-card); padding: 12px 16px; }
    h2 { font-size: 15px; margin: 0 0 6px; }
    p { margin: 0; }
    .lead { line-height: 1.6; }
    .lead strong { font-weight: 500; }
    .raise { display: flex; gap: 8px; align-items: flex-start; margin-block: 10px 6px; padding: 8px 10px; border-radius: var(--radius); background: var(--bg); font-size: 13px; }
    .raise svg { flex: none; color: var(--out); margin-block-start: 1px; }
    .raise strong { font-weight: 500; }
    .steps { display: flex; gap: 6px; align-items: center; font-size: 13px; color: var(--fg-muted); }
    details { margin-block-start: 8px; border-block-start: 1px solid var(--border); }
    summary { display: flex; align-items: center; justify-content: space-between; min-height: 44px; cursor: pointer; list-style: none; font-size: 13px; color: var(--fg-muted); }
    summary::-webkit-details-marker { display: none; }
    summary:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; border-radius: var(--radius); }
    details[open] summary svg { transform: rotate(180deg); }
    .eq { display: flex; align-items: flex-start; }
    .term { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; align-items: center; text-align: center; }
    .v { font-size: 20px; font-weight: 500; line-height: 30px; }
    .four .v { font-size: 18px; }
    .total .v { font-weight: 700; }
    .l { font-size: 12px; color: var(--fg-muted); line-height: 1.4; }
    .op { flex: none; font-size: 18px; line-height: 30px; color: var(--fg-muted); padding-inline: 2px; }
    .sub { font-size: 12px; color: var(--fg-muted); margin-block-start: 10px; }
    dl { margin: 0; }
    .line { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding-block: 4px; }
    .note { color: var(--fg-muted); font-size: 13px; }
    dd { margin: 0; }
    dd.zero { color: var(--fg-muted); }
    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  `,
})
export class TargetCard {
  readonly breakdown = input.required<TargetBreakdown>();
  protected readonly fmt = fmt;
  protected readonly signed = signed;
  protected readonly abs = Math.abs;
}
