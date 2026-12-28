import { Component, computed, inject, signal } from '@angular/core';
import { LucideChevronLeft, LucideChevronRight, LucideFlag } from '@lucide/angular';
import { KalState } from '../../core/kal-state';
import { addDays, dateRange, ENTRY_WINDOW_DAYS, summarizeWeek } from '../../domain';
import { balanceLabel, dayLetter, fmt, shortDate, signedKg } from '../../shared/format';
import { realityLine } from '../../shared/reality-line';
import { QuickAddService } from '../today/quick-add.service';
import { CHART_H, CHART_W, weekTitle, weightView } from './weight.logic';

@Component({
  selector: 'app-weight',
  imports: [LucideChevronLeft, LucideChevronRight, LucideFlag],
  template: `
    @if (view(); as v) {
      <header class="row nav">
        <button type="button" aria-label="שבוע קודם" [disabled]="!v.canGoBack" (click)="week.set(v.previous!.start)"><svg lucideChevronRight [size]="18"></svg></button>
        <h2>{{ weekTitle(v.week.start, v.thisWeek.start) }}@if (v.week.start !== v.thisWeek.start) { <span class="num small muted">{{ shortDate(v.week.start) }}–{{ shortDate(weekEnd(v.week.start)) }}</span> }</h2>
        <button type="button" aria-label="שבוע הבא" [disabled]="!v.canGoForward" (click)="shiftWeek(7)"><svg lucideChevronLeft [size]="18"></svg></button>
      </header>

      <section class="hero">
        @if (v.week.meanKg; as mean) {
          <div class="big"><span class="num">{{ fmt(mean, 1) }}</span> <small>ק״ג ממוצע</small></div>
          @if (v.week.changeKg !== null) {
            <div class="small">
              <span class="num" dir="ltr" [class.down]="v.week.changeKg < 0">{{ signedKg(v.week.changeKg) }}</span> ק״ג משבוע שעבר@if (v.previous?.meanKg; as last) { <span class="muted">(<span class="num">{{ fmt(last, 1) }}</span>)</span> }
            </div>
          }
        } @else {
          <div class="title">{{ v.week.start === v.thisWeek.start ? 'עוד לא נשקלת השבוע' : 'לא נשקלת בשבוע הזה' }}</div>
        }
        @if (deficit(); as d) {
          <div class="deficit small muted">
            {{ balanceLabel(d.totalDeficitKcal) }} <span class="num">{{ fmt(abs(d.totalDeficitKcal!)) }}</span> קל׳ · צפוי <span class="num" dir="ltr">{{ signedKg(d.expectedChangeKg!) }}</span> ק״ג@if (v.week.changeKg !== null) { · בפועל <span class="num" dir="ltr">{{ signedKg(v.week.changeKg) }}</span> }
          </div>
        }
      </section>

      @if (v.lostKg !== null) {
        <section class="progress">
          <div class="track" role="img" [attr.aria-label]="progressLabel()"><i [style.width.%]="v.progress * 100"></i></div>
          <div class="ticks" aria-hidden="true">
            @for (t of v.ticks; track $index) { <b [class.on]="t.reached" [style.inset-inline-start.%]="t.pct"></b> }
          </div>
          <div class="ends small muted">
            <span>התחלה <span class="num">{{ fmt(v.startKg, 1) }}</span></span>
            <span>{{ v.lostKg >= 0 ? 'ירדו' : 'עלו' }} <span class="num">{{ fmt(v.lostKg >= 0 ? v.lostKg : -v.lostKg, 1) }}</span> · נשארו <span class="num">{{ fmt(v.leftKg, 1) }}</span></span>
            <span>יעד <span class="num">{{ fmt(v.targetKg, 1) }}</span></span>
          </div>
          @if (v.milestones.next; as n) {
            <p class="next small"><svg lucideFlag [size]="15" aria-hidden="true"></svg>{{ n.target ? 'היעד' : 'אבן הדרך הבאה' }}: <span class="num" dir="ltr">−{{ fmt(n.kg, 1) }}</span> ק״ג · עוד <span class="num">{{ fmt(n.leftKg, 1) }}</span></p>
          } @else if (v.milestones.reachedTarget) {
            <p class="next small"><svg lucideFlag [size]="15" aria-hidden="true"></svg>הגעת ליעד</p>
          }
        </section>
      }

      <p class="alert" [class]="reality().tone">
        {{ reality().text }}@if (v.eta && reality().tone !== 'neutral') { · צפי <span class="num">{{ shortDate(v.eta) }}</span> }
      </p>

      @if (v.chart.points.length > 0) {
        <section class="card">
          <h3 class="small">שבועיים לפי יום</h3>
          <div class="legend small muted">
            @for (m of v.chart.means; track $index) {
              <span [class.before]="m.before"><i></i>{{ m.before ? 'שבוע קודם' : weekTitle(v.week.start, v.thisWeek.start) }} <span class="num">{{ fmt(m.kg, 1) }}</span></span>
            }
          </div>
          <svg [attr.viewBox]="'0 0 ' + W + ' ' + H" role="img" [attr.aria-label]="chartLabel()">
            @for (t of v.chart.ticks; track $index) {
              <line class="grid" x1="30" [attr.x2]="W" [attr.y1]="t.y" [attr.y2]="t.y" />
              <text class="tick" x="0" [attr.y]="t.y + 3">{{ fmt(t.kg, 1) }}</text>
            }
            <line class="divider" [attr.x1]="v.chart.divider" [attr.x2]="v.chart.divider" y1="14" [attr.y2]="H - 22" />
            @for (m of v.chart.means; track $index) {
              <line class="mean" [class.before]="m.before" [attr.x1]="m.x1" [attr.x2]="m.x2" [attr.y1]="m.y" [attr.y2]="m.y" />
            }
            @for (l of v.chart.lines; track $index) {
              <polyline class="line" [attr.points]="l" />
            }
            @for (p of v.chart.points; track p.key) {
              <circle [class.now]="p.current" [class.before]="p.before" [attr.cx]="p.x" [attr.cy]="p.y" [attr.r]="p.current ? 5 : 3.5" />
              @if (p.note !== null) {
                <text class="change" [class.now]="p.current" [attr.x]="p.x" [attr.y]="p.y - 9">{{ p.note }}</text>
              }
            }
            @for (l of v.chart.labels; track $index) {
              <text class="label" [class.now]="l.current" [class.before]="l.before" [attr.x]="l.x" [attr.y]="H - 8">{{ l.text }}</text>
            }
          </svg>
        </section>
      }

      <section class="days">
        <h3 class="small muted">{{ v.week.start !== v.thisWeek.start ? 'השקילות ב' + weekTitle(v.week.start, v.thisWeek.start) : 'השקילות השבוע' }}</h3>
        @for (d of v.days; track d.date) {
          <div class="row day" [class.missing]="d.kg === null">
            <span>{{ dayLetter(d.date) }} <span class="num">{{ shortDate(d.date) }}</span>{{ d.date === today() ? ' · היום' : '' }}</span>
            @if (d.kg === null) {
              <span>לא נשקלת</span>
            } @else {
              <span class="num">{{ fmt(d.kg, 1) }}</span>
            }
          </div>
        }
      </section>

      @if (v.gap; as g) {
        <section class="card gap">
          <div class="row"><span>בדיקת דיווח · <span class="num">{{ gapDays(g.from, g.to) }}</span> ימים</span>
            <span [class.error]="g.alert">{{ g.incompleteDays > 0 ? 'לא נבדק' : g.alert ? 'פער' : 'תקין' }}</span></div>
          @if (g.incompleteDays > 0) {
            <div class="muted small">חסרים <span class="num">{{ g.incompleteDays }}</span> ימים מלאים, אי אפשר לבדוק את הדיוק.</div>
          } @else {
            <div class="muted small">צפוי <span class="num">{{ fmt(g.expectedChangeKg, 1) }}</span> · בפועל <span class="num">{{ fmt(g.actualChangeKg, 1) }}</span> kg</div>
            @if (g.alert) {
              <div class="small">פער של כ-<span class="num">{{ fmt(g.gapKcalPerDay) }}</span> קל׳ ביום בין הדיווח למשקל</div>
            }
          }
        </section>
      }

      <button type="button" class="add" (click)="quickAdd.open('weight')">+ הוספת שקילה</button>
    }
  `,
  styles: `
    .nav { margin-block: 8px; }
    .nav h2 { display: flex; align-items: baseline; gap: 8px; }
    .hero { margin-block: 4px; }
    .deficit { margin-top: 4px; }
    .big { font-size: 34px; font-weight: 500; line-height: 1.2; }
    .big small { font-size: 15px; font-weight: 400; color: var(--fg-muted); }
    .down { color: var(--out); }
    .title { font-size: 17px; font-weight: 500; }
    .progress { margin-block: 12px; }
    .track { height: 8px; border-radius: 999px; background: var(--border); overflow: hidden; }
    .track i { display: block; height: 100%; background: var(--out); border-radius: 999px; }
    .ticks { position: relative; height: 6px; }
    .ticks b { position: absolute; top: 0; width: 2px; height: 6px; background: var(--fg-muted); }
    .ticks b.on { background: var(--out); }
    .next { margin: 6px 0 0; }
    .next svg { color: var(--out); vertical-align: -3px; margin-inline-end: 6px; }
    .ends { display: flex; justify-content: space-between; gap: 8px; margin-top: 4px; }
    .alert { margin-block: 12px; }
    .card { margin-block: 12px; }
    h3 { margin: 0 0 6px; font-weight: 500; }
    .card svg { display: block; width: 100%; height: auto; direction: ltr; }
    .grid { stroke: var(--border); }
    .tick, .change, .label { font-size: 10px; fill: var(--fg-muted); font-variant-numeric: tabular-nums; }
    .change { font-size: 9px; }
    .label.before { opacity: 0.6; }
    .divider { stroke: var(--border); stroke-dasharray: 2 3; }
    .change, .label { text-anchor: middle; }
    .change.now, .label.now { fill: var(--fg); font-weight: 700; }
    .line { fill: none; stroke: var(--neutral-bar); stroke-width: 2; }
    .mean { stroke: var(--fg-muted); stroke-dasharray: 4 3; }
    .mean.before { opacity: 0.5; }
    .legend { display: flex; flex-wrap: wrap; gap: 4px 12px; margin-bottom: 4px; }
    .legend .before { opacity: 0.7; }
    .legend i { display: inline-block; width: 14px; border-top: 1px dashed var(--fg-muted); vertical-align: middle; margin-inline-end: 4px; }
    circle { fill: var(--neutral-bar); }
    circle.before { opacity: 0.5; }
    circle.now { fill: var(--out); }
    .days { margin-block: 12px; }
    .day { padding: 8px 2px; border-bottom: 1px solid var(--border); }
    .day.missing { color: var(--fg-muted); }
    .gap { margin-block: 12px; }
    .add { width: 100%; }
  `,
})
export class WeightPage {
  private readonly state = inject(KalState);
  protected readonly quickAdd = inject(QuickAddService);
  protected readonly fmt = fmt;
  protected readonly signedKg = signedKg;
  protected readonly balanceLabel = balanceLabel;
  protected readonly abs = Math.abs;
  protected readonly weekTitle = weekTitle;
  protected readonly shortDate = shortDate;
  protected readonly dayLetter = dayLetter;
  protected readonly W = CHART_W;
  protected readonly H = CHART_H;
  protected readonly today = this.state.today;
  protected readonly reality = computed(() => realityLine(this.state.reality()));
  /** Start of the week on screen; null is this week. */
  protected readonly week = signal<string | null>(null);

  protected readonly view = computed(() => {
    const profile = this.state.profile();
    const goal = this.state.goal();
    if (!profile || !goal) return null;
    return weightView({
      today: this.state.today(),
      goal,
      weighIns: this.state.weighIns(),
      energy: this.state.recentEnergy(),
      lowDayThresholdKcal: profile.settings.lowDayThresholdKcal,
      week: this.week(),
    });
  });

  /** §21: the week's cumulative deficit from the log and the change it predicts; only inside the loaded entries window. */
  protected readonly deficit = computed(() => {
    const v = this.view();
    const profile = this.state.profile();
    const goal = this.state.goal();
    const today = this.state.today();
    if (!v || !profile || !goal || v.week.start < addDays(today, -ENTRY_WINDOW_DAYS)) return null;
    const s = summarizeWeek({ date: v.week.start, today, entries: this.state.entries(), days: this.state.days(), profile, goal, weighIns: this.state.weighIns() });
    return s.totalDeficitKcal === null ? null : s;
  });

  /** The chart's content as a sentence, for screen readers. */
  protected readonly chartLabel = computed(() => {
    const v = this.view();
    if (!v) return '';
    const points = v.chart.points.map((p) => `${shortDate(p.key)} ${fmt(p.kg, 1)}`).join(', ');
    const means = v.chart.means.map((m) => `${m.before ? 'שבוע קודם' : weekTitle(v.week.start, v.thisWeek.start)} ממוצע ${fmt(m.kg, 1)}`).join(', ');
    return `משקל לפי יום בשבועיים: ${points}. ${means}`;
  });

  protected weekEnd(start: string): string {
    return addDays(start, 6);
  }

  protected shiftWeek(days: number): void {
    const v = this.view();
    if (v) this.week.set(addDays(v.week.start, days));
  }

  protected readonly progressLabel = computed(() => {
    const v = this.view();
    return v ? `${fmt(v.progress * 100)}% מהדרך ליעד` : '';
  });

  protected gapDays(from: string, to: string): number {
    return dateRange(from, to).length;
  }
}
