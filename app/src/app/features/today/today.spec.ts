import { TestBed } from '@angular/core/testing';
import { NOW, seededRepository, type FakeRepository } from '../../../testing/fake-repository';
import { KalState } from '../../core/kal-state';
import { KalRepository } from '../../core/repository';
import { CheckInService } from '../checkin/checkin.service';
import { QuickAddService } from './quick-add.service';
import { Today } from './today';

beforeEach(() => localStorage.clear());

async function render(now = NOW, prepare: (repo: FakeRepository) => void = () => undefined) {
  const repo = seededRepository();
  prepare(repo);
  TestBed.configureTestingModule({ imports: [Today], providers: [{ provide: KalRepository, useValue: repo }] });
  const state = TestBed.inject(KalState);
  state.now.set(now);
  state.start('u1');
  state.now.set(now);
  const fixture = TestBed.createComponent(Today);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('Today', () => {
  it('shows the weigh-in chip, the reality line and the target waterfall', async () => {
    const el = await render();
    expect(el.textContent).toContain('85');
    expect(el.textContent).toContain('אין מספיק שקילות');
    expect(el.textContent).toContain('BMR');
    expect(el.textContent).toContain('יעד');
    expect(el.querySelector('.big')!.classList).not.toContain('good');
  });

  it('shows the week steps average from the days with steps entered', async () => {
    // NOW is Sunday 09-27, the first day of the week, with 15,200 Garmin steps.
    const el = await render();
    expect(el.querySelector('.steps-avg')?.textContent).toContain('15,200');
    expect(el.querySelector('.steps-avg')?.textContent).toContain('יום אחד');
  });

  it('hides the steps average while no steps were entered this week', async () => {
    const el = await render(NOW, (repo) => (repo.days = []));
    expect(el.querySelector('.steps-avg')).toBeNull();
  });

  it('opens the check-in automatically after 22:00', async () => {
    await render(new Date('2026-09-27T19:30:00Z'));
    expect(TestBed.inject(CheckInService).open()).toBe(true);
  });

  it('does not open the check-in before 22:00', async () => {
    await render();
    expect(TestBed.inject(CheckInService).open()).toBe(false);
  });

  it('closes a sheet it opened by itself once the day turns out to be checked in', async () => {
    await render(new Date('2026-09-27T19:30:00Z'));
    const service = TestBed.inject(CheckInService);
    expect(service.open()).toBe(true);
    TestBed.inject(KalState).days.update((days) => days.map((d) => ({ ...d, checkedInAt: '2026-09-27T19:31:00Z' })));
    TestBed.tick();
    expect(service.open()).toBe(false);
  });

  it('keeps a sheet the owner opened on a checked-in day', async () => {
    await render();
    TestBed.inject(KalState).days.update((days) => days.map((d) => ({ ...d, checkedInAt: '2026-09-27T09:00:00Z' })));
    const service = TestBed.inject(CheckInService);
    service.show();
    TestBed.tick();
    expect(service.open()).toBe(true);
  });

  it('shows the logging streak chip, dashed while today is not logged yet', async () => {
    // food yesterday only
    const el = await render(NOW, (repo) => (repo.entries = [{ ...repo.entries[0], id: 'y1', date: '2026-09-26', kcal: 1500 }]));
    const chip = el.querySelector('.chip.streak')!;
    expect(chip.textContent).toContain('יום אחד');
    expect(chip.textContent).toContain('היום?');
    expect(chip.classList).toContain('pending');
  });

  it('waits with the check-in while a celebration is open', async () => {
    await render(new Date('2026-09-27T19:30:00Z'), (repo) => (repo.celebrations = { seen: [] }));
    expect(TestBed.inject(CheckInService).open()).toBe(false);
  });

  it('reads like a dashboard: eaten today, the week average with today, and the week balance', async () => {
    // NOW is Sunday 09-27: 320 kcal so far; no finished day this week yet
    const el = await render();
    expect(el.querySelector('.kpi.eaten')?.textContent).toContain('320');
    expect(el.querySelector('.kpi.avg')?.textContent).toContain('320');
    expect(el.querySelector('.kpi.avg')?.textContent).toContain('היום בלבד');
    expect(el.querySelector('.kpi.balance')?.textContent).toContain('נספר מימים שהסתיימו');
  });

  it('answers why the target is what it is, with the calculation one tap away', async () => {
    const el = await render();
    expect(el.querySelector('app-target-card h2')?.textContent).toContain('למה היעד היום');
    expect(el.querySelector('app-target-card .raise')?.textContent).toContain('מה מעלה את היעד');
    expect(el.querySelector('app-target-card details')?.hasAttribute('open')).toBe(false);
  });

  it('opens the weigh-in prompt while today has no weigh-in, once a day', async () => {
    await render(NOW, (repo) => (repo.weighIns = [{ date: '2026-09-25', kg: 85.4 }]));
    const quickAdd = TestBed.inject(QuickAddService);
    expect(quickAdd.tab()).toBe('weight');
    expect(quickAdd.auto()).toBe(true);
    quickAdd.close();
    TestBed.tick();
    expect(quickAdd.tab()).toBeNull();

    // Coming back to the app, or a fresh start of it, does not ask again the same day.
    document.dispatchEvent(new Event('visibilitychange'));
    TestBed.inject(KalState).now.set(NOW); // the event refreshes the clock to the real date
    TestBed.tick();
    expect(quickAdd.tab()).toBeNull();
    TestBed.resetTestingModule();
    await render(NOW, (repo) => (repo.weighIns = []));
    expect(TestBed.inject(QuickAddService).tab()).toBeNull();
  });

  it('prompts again the next day', async () => {
    localStorage.setItem('kal.weighInPrompted', '2026-09-26');
    await render(NOW, (repo) => (repo.weighIns = []));
    expect(TestBed.inject(QuickAddService).tab()).toBe('weight');
  });

  it('counts a finished day by what was logged, however little', async () => {
    const el = await render(new Date('2026-09-28T09:00:00Z'), (repo) => (repo.entries = [{ ...repo.entries[0], date: '2026-09-27', kcal: 751 }]));
    expect(el.querySelector('.balance .l')?.textContent).toContain('גירעון מצטבר השבוע');
    expect(el.querySelector('.balance .unlogged')).toBeNull();
  });

  it('does not count a finished day without food, and says so', async () => {
    // Tuesday: Sunday has food, Monday nothing.
    const el = await render(new Date('2026-09-29T09:00:00Z'), (repo) => (repo.entries = [{ ...repo.entries[0], date: '2026-09-27', kcal: 1500 }]));
    expect(el.querySelector('.balance')?.textContent).toContain('יום אחד שהסתיים');
    expect(el.querySelector('.balance .unlogged')?.textContent).toContain('יום אחד בלי אוכל רשום');
  });

  it('does not prompt for a weigh-in when today is weighed', async () => {
    await render();
    expect(TestBed.inject(QuickAddService).tab()).toBeNull();
  });

  it('leaves the weight to the check-in after 22:00', async () => {
    await render(new Date('2026-09-27T19:30:00Z'), (repo) => (repo.weighIns = []));
    expect(TestBed.inject(QuickAddService).tab()).toBeNull();
    expect(TestBed.inject(CheckInService).open()).toBe(true);
  });
});
