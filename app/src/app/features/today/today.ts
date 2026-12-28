import { Component, computed, effect, inject } from '@angular/core';
import { LucideFlame, LucideMoon, LucidePlus, LucideScale } from '@lucide/angular';
import { KalState } from '../../core/kal-state';
import { kcalPerStep, localTime, settingsOf, summarizeWeek, weekStepsAverage } from '../../domain';
import { BulletBar } from '../../shared/bullet-bar';
import { fmt, warningText } from '../../shared/format';
import { realityLine } from '../../shared/reality-line';
import { CelebrationService } from '../celebrations/celebration.service';
import { CHECKIN_HOUR, shouldPromptCheckIn } from '../checkin/checkin.logic';
import { CheckInService } from '../checkin/checkin.service';
import { QuickAddService } from './quick-add.service';
import { TargetCard } from './target-card';
import { staleSyncHours, streakChip, targetBreakdown, weekTiles } from './today.logic';

@Component({
  selector: 'app-today',
  imports: [BulletBar, LucidePlus, LucideScale, LucideMoon, LucideFlame, TargetCard],
  template: `
    @if (summary(); as s) {
      <div class="row top">
        @if (streak(); as k) {
          <span class="chip streak" [class.pending]="!k.today" role="img" [attr.aria-label]="k.label">
            <svg lucideFlame [size]="16" aria-hidden="true"></svg>@if (k.one) {יום אחד} @else {<span class="num">{{ k.count }}</span> ימים}@if (!k.today) {<span> · היום?</span>}
          </span>
        }
        <button type="button" class="chip" [class.missing]="!weighIn()" (click)="quickAdd.open('weight')">
          <svg lucideScale [size]="16"></svg>
          @if (weighIn(); as w) { <span class="num">{{ fmt(w.kg, 1) }}</span> ק״ג } @else { + שקילה היום }
        </button>
        <button type="button" class="chip" (click)="checkin.show()"><svg lucideMoon [size]="16"></svg> סגירת יום</button>
      </div>

      <section class="hero">
        <div class="muted small">נשאר לאכול</div>
        <div class="big">
          <span class="num" [class.over]="s.remainingKcal < 0">{{ fmt(s.remainingKcal) }}</span>
          <span class="of">מתוך <span class="num">{{ fmt(s.targetKcal) }}</span></span>
        </div>
      </section>

      <section class="kpis" aria-label="סיכום">
        <div class="kpi eaten">
          <span class="l">אכלתי היום</span>
          <span class="v num">{{ fmt(s.intake.kcal) }}</span>
          <span class="sub">קל׳ עד עכשיו</span>
        </div>
        <div class="kpi avg">
          <span class="l">ממוצע ליום השבוע</span>
          @if (tiles().avg; as a) {
            <span class="v num">{{ fmt(a.kcal) }}</span>
            <span class="sub">@if (a.days === 1) { היום בלבד } @else { <span class="num">{{ a.days }}</span> ימים, כולל היום }</span>
          } @else {
            <span class="v">—</span><span class="sub">היעד עוד לא התחיל</span>
          }
        </div>
        <div class="kpi wide balance">
          @if (tiles().balance; as d) {
            <span class="l">{{ d.label }} השבוע</span>
            <span class="v"><span class="num">{{ fmt(d.kcal) }}</span> <span class="unit">קל׳</span></span>
            <span class="sub">
              @if (d.days === 1) { יום אחד שהסתיים } @else { <span class="num">{{ d.days }}</span> ימים שהסתיימו }
              · צפוי <span class="num">{{ d.expected }}</span> ק״ג@if (d.actual) { · במשקל <span class="num">{{ d.actual }}</span> ק״ג}
            </span>
            @if (d.penalized > 0) {
              <span class="sub penalty">@if (d.penalized === 1) { יום אחד לא הוזן במלואו ונחשב } @else { <span class="num">{{ d.penalized }}</span> ימים לא הוזנו במלואם ונחשבים } <span class="num">{{ fmt(missingKcal()) }}</span> קל׳</span>
            }
          } @else {
            <span class="l">גירעון מצטבר השבוע</span>
            <span class="v">—</span>
            <span class="sub">נספר מימים שהסתיימו, ויופיע כאן מחר</span>
          }
        </div>
      </section>
      <p class="alert reality" [class]="reality().tone">{{ reality().text }}</p>

      @if (staleHours(); as h) {
        <div class="alert warning row">
          <span>סנכרון Garmin אחרון לפני <span class="num">{{ h }}</span> שעות</span>
          <button type="button" (click)="checkin.show()">הזנה ידנית</button>
        </div>
      }
      @for (w of s.warnings; track $index) {
        <div class="alert warning">{{ warningText(w) }}</div>
      }

      <section class="bars">
        <app-bullet-bar label="קלוריות" [value]="s.intake.kcal" [target]="s.targetKcal" [max]="s.macros.kcal.max" tone="out" />
        <app-bullet-bar label="חלבון" unit="g" [value]="s.intake.protein" [target]="s.macros.protein.target" [max]="s.macros.protein.max" tone="in" />
        <app-bullet-bar label="פחמימות" unit="g" [value]="s.intake.carbs" [target]="s.macros.carbs.target" [max]="s.macros.carbs.max" tone="in" />
        <app-bullet-bar label="שומן" unit="g" [value]="s.intake.fat" [target]="s.macros.fat.target" [max]="s.macros.fat.max" tone="in" />
        @if (s.intake.kcalWithoutMacros > 0) {
          <p class="muted small"><span class="num">{{ fmt(s.intake.kcalWithoutMacros) }}</span> קל׳ בלי פירוט מאקרו</p>
        }
      </section>

      @if (breakdown(); as b) {
        <app-target-card [breakdown]="b" />
      }
      @if (stepsAverage(); as a) {
        <p class="muted small steps-avg">ממוצע צעדים השבוע <span class="num">{{ fmt(a.avg) }}</span> · @if (a.days === 1) { יום אחד } @else { <span class="num">{{ a.days }}</span> ימים }</p>
      }

      <ul class="entries">
        @for (e of s.entries; track e.id) {
          <li>
            <button type="button" class="entry" (click)="quickAdd.edit(e)">
              <span class="muted num">{{ e.time }}</span>
              <span class="name">{{ e.name }}</span>
              <span class="num">{{ fmt(e.kcal) }}</span>
            </button>
          </li>
        } @empty {
          <li class="muted small">עוד לא נרשם כלום היום</li>
        }
      </ul>

      <button type="button" class="fab primary" aria-label="הוספה" (click)="quickAdd.open('meal')"><svg lucidePlus [size]="22"></svg></button>
    }
  `,
  styles: `
    :host { display: block; padding-block-end: 72px; } /* keep the last entry clear of the FAB */
    .hero { text-align: center; padding: 16px 0 8px; }
    .big { display: flex; justify-content: center; align-items: baseline; gap: 8px; font-size: 34px; font-weight: 500; }
    .big .over { color: var(--danger); }
    .of { font-size: 20px; font-weight: 400; color: var(--fg-muted); }
    .bars { margin-block: 12px; }
    .top { margin-block: 8px; }
    .chip { min-height: 44px; border-radius: 999px; padding: 0 12px; display: inline-flex; gap: 6px; align-items: center; }
    .chip.missing { border-color: var(--primary); color: var(--primary); }
    .chip.streak { border: 1px solid var(--border); background: var(--card); }
    .chip.streak svg { color: var(--in); }
    .chip.streak.pending { border-style: dashed; color: var(--fg-muted); }
    .chip.streak.pending svg { color: var(--fg-muted); }
    .reality { margin-block: 8px 0; }
    .kpis { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-block: 4px 0; }
    .kpi { display: flex; flex-direction: column; gap: 2px; padding: 8px 12px; background: var(--card); border: 1px solid var(--border); border-radius: var(--radius-card); }
    .kpi.wide { grid-column: 1 / -1; }
    .kpi .l, .kpi .sub { font-size: 12px; color: var(--fg-muted); }
    .kpi .v { font-size: 20px; font-weight: 500; line-height: 1.3; }
    .kpi .unit { margin-inline-start: 4px; font-size: 13px; font-weight: 400; color: var(--fg-muted); }
    .steps-avg { margin: 8px 0 0; text-align: center; }
    .entries { list-style: none; margin: 12px 0 0; padding: 0; border-block-start: 1px solid var(--border); }
    .entry { display: grid; grid-template-columns: auto 1fr auto; gap: 8px; width: 100%; border: none;
      border-block-end: 1px solid var(--border); border-radius: 0; background: none; text-align: start; }
    .fab { position: fixed; inset-inline-end: 16px; inset-block-end: calc(80px + env(safe-area-inset-bottom));
      width: 56px; height: 56px; border-radius: 50%; padding: 0; display: grid; place-items: center; z-index: 4; }
  `,
})
export class Today {
  private readonly state = inject(KalState);
  protected readonly quickAdd = inject(QuickAddService);
  protected readonly fmt = fmt;
  protected readonly warningText = warningText;
  protected readonly summary = this.state.todaySummary;
  protected readonly staleHours = computed(() => staleSyncHours(this.state.profile()?.garminLastSyncAt, this.state.now()));
  protected readonly checkin = inject(CheckInService);
  private readonly celebrate = inject(CelebrationService);
  protected readonly weighIn = this.state.todayWeighIn;
  protected readonly streak = computed(() => {
    const a = this.state.achievements();
    return a ? streakChip(a.logging) : null;
  });
  protected readonly reality = computed(() => realityLine(this.state.reality()));
  /** §20: Sunday to today, days with steps entered. */
  protected readonly stepsAverage = computed(() => weekStepsAverage(this.state.days(), this.state.today()));
  protected readonly breakdown = computed(() => {
    const s = this.summary();
    const profile = this.state.profile();
    const goal = this.state.goal();
    return s && profile && goal ? targetBreakdown(s, settingsOf(profile).defaultSteps, goal.paceKgPerWeek, kcalPerStep(s.trendKg, profile.heightCm)) : null;
  });
  /** §22: this week's average intake (today included) and its cumulative deficit (finished days, as on the week screen). */
  protected readonly tiles = computed(() => {
    const profile = this.state.profile();
    const goal = this.state.goal();
    if (!profile || !goal) return { avg: null, balance: null };
    const today = this.state.today();
    const week = summarizeWeek({ date: today, today, entries: this.state.entries(), days: this.state.days(), profile, goal, weighIns: this.state.weighIns() });
    return weekTiles(week, goal.startDate);
  });

  protected readonly missingKcal = computed(() => {
    const profile = this.state.profile();
    return profile ? settingsOf(profile).missingDayKcal : null;
  });

  constructor() {
    // §22: the daily weigh-in prompt — the weight sheet opens by itself once a day while today has no weigh-in (before the evening check-in, which asks for it too).
    effect(() => {
      const today = this.state.today();
      if (!this.summary() || this.state.todayWeighIn()) return;
      if (this.quickAdd.tab() !== null || this.checkin.open() || this.celebrate.due().length > 0) return;
      if (this.quickAdd.promptedFor() === today || localTime(this.state.now()) >= CHECKIN_HOUR) return;
      this.quickAdd.prompt(today);
    });
    effect(() => {
      const today = this.state.today();
      const day = this.state.todayDay();
      if (this.checkin.open()) {
        // A sheet that opened by itself goes away once the day turns out to be checked in (e.g. on another device).
        if (this.checkin.auto() && day?.checkedInAt) this.checkin.close();
      } else if (this.celebrate.due().length === 0 && shouldPromptCheckIn(this.state.now(), day, this.checkin.dismissedFor() === today)) {
        this.checkin.show(true);
      }
    });
  }
}
