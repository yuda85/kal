import { TestBed } from '@angular/core/testing';
import { NOW, seededRepository } from '../../../testing/fake-repository';
import { KalState } from '../../core/kal-state';
import { KalRepository } from '../../core/repository';
import { WeightPage } from './weight';

describe('WeightPage styles', () => {
  it('never stretches an icon: the svg rule is scoped to .card, not bare', () => {
    const css = (WeightPage as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles.join('');
    const compact = css.replace(/\s+/g, '');
    // A bare `svg { ... }` rule (emulated encapsulation: `svg[_ngcontent-...]`) would also
    // stretch the lucide flag icons in `.next`, which are flex children next to text.
    expect(compact.startsWith('svg[_ngcontent-%COMP%]{')).toBe(false);
    expect(compact).not.toContain('}svg[_ngcontent-%COMP%]{');
    expect(compact).toContain('.card[_ngcontent-%COMP%]svg[_ngcontent-%COMP%]{');
  });
});

async function render() {
  const repo = seededRepository();
  // NOW is Sunday 2026-09-27: a weigh-in last Friday, and today's.
  repo.weighIns = [
    { date: '2026-09-25', kg: 86 },
    { date: '2026-09-27', kg: 85 },
  ];
  TestBed.configureTestingModule({ imports: [WeightPage], providers: [{ provide: KalRepository, useValue: repo }] });
  const state = TestBed.inject(KalState);
  state.now.set(NOW);
  state.start('u1');
  const fixture = TestBed.createComponent(WeightPage);
  await fixture.whenStable();
  return fixture;
}

describe('WeightPage', () => {
  it('leads with the week mean and steps back through the weeks', async () => {
    const fixture = await render();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.nav h2')!.textContent).toContain('השבוע');
    expect(el.querySelector('.big')!.textContent).toContain('85');
    expect(el.querySelector('.hero')!.textContent).toContain('−1');
    const [back, next] = Array.from(el.querySelectorAll<HTMLButtonElement>('.nav button'));
    expect(next.disabled).toBe(true);

    back.click();
    await fixture.whenStable();
    expect(el.querySelector('.nav h2')!.textContent).toContain('שבוע 20.9');
    expect(el.querySelector('.big')!.textContent).toContain('86');
    expect(el.querySelector('.days h3')!.textContent).toContain('השקילות בשבוע 20.9');
    expect(el.querySelectorAll('.day')).toHaveLength(7);
    expect(next.disabled).toBe(false);

    next.click();
    await fixture.whenStable();
    expect(el.querySelector('.nav h2')!.textContent).toContain('השבוע');
  });

  it('names the next weight milestone', async () => {
    const el = (await render()).nativeElement as HTMLElement;
    // mean 85 this week against a 90 kg start: 4 kg reached, 6 kg next
    expect(el.querySelector('.next')!.textContent).toContain('אבן הדרך הבאה');
    expect(el.querySelector('.next')!.textContent).toContain('−6');
    expect(el.querySelectorAll('.ticks b.on')).toHaveLength(2);
  });
});
