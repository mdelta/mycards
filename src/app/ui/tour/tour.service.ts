import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NavController, Platform } from '@ionic/angular';
import { TranslocoService } from '@jsverse/transloco';
import type { Subscription } from 'rxjs';
import { Subject } from 'rxjs';

import { CardService } from '../../domain/services/card-service';
import { SETTINGS_STORE } from '../../infrastructure/providers';

type TourPage = 'home' | 'card' | 'edit';

/** One tip: its texts are `tour.<key>.*`; `target` is the `data-tour` value of the button it points at. */
interface TourStep {
  key: string;
  page: TourPage;
  target?: string;
}

export const TOUR_STEPS: readonly TourStep[] = [
  { key: 'add', page: 'home', target: 'add' },
  { key: 'backup', page: 'home', target: 'backup' },
  { key: 'show', page: 'card', target: 'show' },
  { key: 'tags', page: 'edit', target: 'tags' },
  { key: 'lockScreen', page: 'edit', target: 'lock-screen' },
  { key: 'tagFilter', page: 'home', target: 'tag-filter' },
  { key: 'done', page: 'home' },
];

export interface TourTip {
  key: string;
  index: number;
  count: number;
  /** Where the button is on screen; without it, the tip is shown in the middle. */
  rect?: { top: number; left: number; width: number; height: number };
}

/** What the card list should do: reload its cards, or start adding the first card or an import. */
export type TourEvent = 'cards' | 'scan' | 'import';

/** EAN-13 with a valid check digit, so the sample card shows a real barcode. */
const SAMPLE_NUMBER = '1234567890128';
const WAIT_MS = 4000;
const POLL_MS = 80;

/** Tour for new users over a sample card that is deleted afterwards (F-25, ADR-0028). */
@Injectable({ providedIn: 'root' })
export class TourService {
  private readonly cardService = inject(CardService);
  private readonly settings = inject(SETTINGS_STORE);
  private readonly transloco = inject(TranslocoService);
  private readonly nav = inject(NavController);
  private readonly router = inject(Router);
  private readonly platform = inject(Platform);
  private readonly document = inject(DOCUMENT);

  readonly active = signal(false);
  readonly tip = signal<TourTip | undefined>(undefined);
  readonly events = new Subject<TourEvent>();

  private sampleId?: string;
  private target?: Element;
  private run = 0;
  private back?: Subscription;
  private leftoverChecked = false;

  /** Deletes a sample card left over from a tour that was interrupted, e.g. by closing the app. */
  async deleteLeftover(): Promise<void> {
    if (this.leftoverChecked || this.active()) {
      return;
    }
    this.leftoverChecked = true;
    this.sampleId = await this.settings.tourSampleCard().catch(() => undefined);
    await this.deleteSample();
  }

  /** Starts the tour once per install, when there are no cards yet. */
  async startIfNew(): Promise<void> {
    if (!this.active() && !(await this.settings.tourStarted())) {
      await this.start();
    }
  }

  async start(): Promise<void> {
    if (this.active()) {
      return;
    }
    this.active.set(true);
    this.leftoverChecked = true;
    // Back ends the tour before pages or overlays handle it.
    this.back = this.platform.backButton.subscribeWithPriority(150, () => void this.end());
    try {
      await this.settings.setTourStarted();
      const t = (key: string): string => this.transloco.translate(`tour.sample.${key}`);
      const tag = await this.cardService.ensureTag(t('tag'));
      const card = await this.cardService.create({
        storeName: t('storeName'),
        cardId: SAMPLE_NUMBER,
        barcodeType: 'EAN_13',
        tagIds: [tag.id],
      });
      this.sampleId = card.id;
      await this.settings.setTourSampleCard(card.id);
      this.events.next('cards');
      if (!this.active()) {
        // The tour ended while the sample card was being added.
        await this.deleteSample();
        return;
      }
    } catch {
      await this.end();
      return;
    }
    await this.show(0);
  }

  next(): Promise<void> {
    const tip = this.tip();
    return tip ? this.show(tip.index + 1) : Promise.resolve();
  }

  /** Ends the tour at any point; `then` is the choice on the last tip. */
  async end(then: 'start' | 'scan' | 'import' = 'start'): Promise<void> {
    if (!this.active()) {
      return;
    }
    this.run++;
    this.active.set(false);
    this.tip.set(undefined);
    this.target = undefined;
    this.back?.unsubscribe();
    this.back = undefined;
    await this.deleteSample();
    if (this.router.url !== '/home') {
      await this.nav.navigateRoot(['/home']);
    }
    if (then !== 'start') {
      this.events.next(then);
    }
  }

  /** Measures the button again, e.g. after the screen was rotated. */
  remeasure(): void {
    const tip = this.tip();
    if (tip && this.target) {
      this.tip.set({ ...tip, rect: rectOf(this.target) });
    }
  }

  private async show(index: number): Promise<void> {
    const step = TOUR_STEPS[index];
    if (!step) {
      await this.end();
      return;
    }
    const run = ++this.run;
    this.tip.set(undefined);
    this.target = undefined;
    if (step.key === 'done') {
      await this.deleteSample();
    }
    const url = this.urlOf(step.page);
    if (this.router.url !== url) {
      await (step.page === 'home' ? this.nav.navigateRoot(url) : this.nav.navigateForward(url));
    }
    const target = step.target ? await this.waitForTarget(step.target, run) : undefined;
    if (run !== this.run) {
      return;
    }
    this.target = target;
    this.tip.set({
      key: step.key,
      index,
      count: TOUR_STEPS.length,
      rect: target ? rectOf(target) : undefined,
    });
  }

  private urlOf(page: TourPage): string {
    if (page === 'home' || !this.sampleId) {
      return '/home';
    }
    return page === 'card' ? `/cards/${this.sampleId}` : `/cards/${this.sampleId}/edit`;
  }

  /** The button on the visible page, once page transitions and scrolling have finished. */
  private async waitForTarget(name: string, run: number): Promise<Element | undefined> {
    let last: string | undefined;
    let scrolled = false;
    for (let waited = 0; waited < WAIT_MS && run === this.run; waited += POLL_MS) {
      const element = [...this.document.querySelectorAll(`[data-tour="${name}"]`)].find(isVisible);
      if (element) {
        if (!scrolled) {
          element.scrollIntoView({ block: 'center' });
          scrolled = true;
        }
        const rect = JSON.stringify(rectOf(element));
        if (rect === last) {
          return element;
        }
        last = rect;
      }
      await new Promise((resolve) => setTimeout(resolve, POLL_MS));
    }
    return undefined;
  }

  private async deleteSample(): Promise<void> {
    const id = this.sampleId;
    if (!id) {
      return;
    }
    this.sampleId = undefined;
    await this.cardService.delete(id).catch(() => undefined);
    await this.settings.setTourSampleCard(undefined).catch(() => undefined);
    this.events.next('cards');
  }
}

function rectOf(element: Element): TourTip['rect'] {
  const { top, left, width, height } = element.getBoundingClientRect();
  return { top, left, width, height };
}

function isVisible(element: Element): boolean {
  const { width, height } = element.getBoundingClientRect();
  return width > 0 && height > 0 && !element.closest('.ion-page-hidden');
}
