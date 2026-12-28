import { DOCUMENT } from '@angular/common';
import type { ElementRef } from '@angular/core';
import { Component, HostListener, computed, effect, inject, viewChild } from '@angular/core';
import { IonButton } from '@ionic/angular';
import { TranslocoDirective } from '@jsverse/transloco';

import { TourService } from './tour.service';

const GAP = 12;
const PADDING = 6;

/** The tour's dark layer with a gap around the button and the tip next to it (F-25, ADR-0028). */
@Component({
  selector: 'app-tour',
  templateUrl: 'tour.component.html',
  styleUrls: ['tour.component.scss'],
  imports: [IonButton, TranslocoDirective],
})
export class TourComponent {
  readonly tour = inject(TourService);
  private readonly document = inject(DOCUMENT);
  private readonly tipElement = viewChild<ElementRef<HTMLElement>>('tip');

  /** The gap around the button, a little larger than the button. */
  readonly spot = computed(() => {
    const rect = this.tour.tip()?.rect;
    return (
      rect && {
        top: rect.top - PADDING,
        left: rect.left - PADDING,
        width: rect.width + 2 * PADDING,
        height: rect.height + 2 * PADDING,
      }
    );
  });

  /** Below the button in the upper half of the screen, above it in the lower half. */
  readonly placement = computed(() => {
    const spot = this.spot();
    if (!spot) {
      return { below: undefined, above: undefined };
    }
    const height = window.innerHeight;
    return spot.top + spot.height / 2 < height / 2
      ? { below: spot.top + spot.height + GAP, above: undefined }
      : { below: undefined, above: height - spot.top + GAP };
  });

  constructor() {
    // Keyboards and screen readers can't reach the page behind the tour.
    effect(() => {
      this.document.querySelector('ion-router-outlet')?.toggleAttribute('inert', this.tour.active());
    });
    // Screen readers start reading the new tip.
    effect(() => {
      if (this.tour.tip()) {
        setTimeout(() => this.tipElement()?.nativeElement.focus());
      }
    });
  }

  @HostListener('window:resize')
  onResize(): void {
    this.tour.remeasure();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    void this.tour.end();
  }
}
