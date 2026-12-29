import { AsyncPipe } from '@angular/common';
import type { ElementRef } from '@angular/core';
import { Component, HostListener, Input, computed, inject, signal, viewChild } from '@angular/core';
import { IonButton, IonIcon, ModalController } from '@ionic/angular';
import { TranslocoDirective } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { close } from 'ionicons/icons';

import type { Photo } from '../../domain/model/card';
import type { Size } from '../../domain/model/photo';
import { PhotoUrlPipe } from '../photo-url.pipe';

import type { Point, Zoom } from './photo-zoom';
import { NO_ZOOM, clampZoom, fittedSize, panBy, toggleZoom, zoomAround } from './photo-zoom';

/** A swipe to the next photo needs this horizontal distance (px) and must be more horizontal than vertical. */
const SWIPE_DISTANCE = 60;
/** A tap moves less than this (px) and is shorter than `TAP_MS`; a double tap is two taps within `TAP_MS`. */
const TAP_SLOP = 10;
const TAP_MS = 300;

type Gesture =
  | { kind: 'pinch'; start: Zoom; distance: number; mid: Point }
  | { kind: 'pan'; last: Point }
  | { kind: 'swipe'; start: Point };

/** Full-screen photo with pinch, double tap and swipe between photos (F-26, ADR-0024). */
@Component({
  selector: 'app-photo-viewer',
  templateUrl: 'photo-viewer.component.html',
  styleUrl: 'photo-viewer.component.scss',
  imports: [AsyncPipe, IonButton, IonIcon, PhotoUrlPipe, TranslocoDirective],
})
export class PhotoViewerComponent {
  private readonly modals = inject(ModalController);
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');

  readonly list = signal<Photo[]>([]);
  readonly index = signal(0);
  readonly zoom = signal<Zoom>(NO_ZOOM);
  readonly photo = computed(() => this.list()[this.index()]);
  readonly transform = computed(() => {
    const { scale, x, y } = this.zoom();
    return `translate(${x}px, ${y}px) scale(${scale})`;
  });

  private natural: Size = { width: 0, height: 0 };
  private readonly pointers = new Map<number, Point>();
  private gesture?: Gesture;
  private tapStart?: { at: Point; time: number };
  private lastTap?: { at: Point; time: number };

  constructor() {
    addIcons({ close });
  }

  @Input() set photos(photos: Photo[]) {
    this.list.set(photos);
  }

  @Input() set start(index: number) {
    this.index.set(index);
  }

  close(): Promise<boolean> {
    return this.modals.dismiss();
  }

  onLoad(event: Event): void {
    const image = event.target as HTMLImageElement;
    this.natural = { width: image.naturalWidth, height: image.naturalHeight };
  }

  /** After a rotation, keeps a zoomed photo within the new screen size. */
  @HostListener('window:resize')
  onResize(): void {
    const [view, photo] = this.sizes();
    this.zoom.set(clampZoom(this.zoom(), view, photo));
  }

  onPointerDown(event: PointerEvent): void {
    (event.target as Element).setPointerCapture?.(event.pointerId);
    const at = this.pointOf(event);
    this.pointers.set(event.pointerId, at);
    if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      this.gesture = { kind: 'pinch', start: this.zoom(), distance: distance(a, b), mid: middle(a, b) };
      this.tapStart = undefined;
    } else if (this.pointers.size === 1) {
      this.tapStart = { at, time: event.timeStamp };
      this.gesture = this.zoom().scale > 1 ? { kind: 'pan', last: at } : { kind: 'swipe', start: at };
    }
  }

  onPointerMove(event: PointerEvent): void {
    if (!this.pointers.has(event.pointerId)) {
      return;
    }
    const at = this.pointOf(event);
    this.pointers.set(event.pointerId, at);
    const gesture = this.gesture;
    const [view, photo] = this.sizes();
    if (gesture?.kind === 'pinch' && this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      const scale = (gesture.start.scale * distance(a, b)) / (gesture.distance || 1);
      this.zoom.set(zoomAround(gesture.start, scale, gesture.mid, middle(a, b), view, photo));
    } else if (gesture?.kind === 'pan') {
      this.zoom.set(panBy(this.zoom(), at.x - gesture.last.x, at.y - gesture.last.y, view, photo));
      gesture.last = at;
    }
  }

  onPointerUp(event: PointerEvent): void {
    if (!this.pointers.delete(event.pointerId)) {
      return;
    }
    const gesture = this.gesture;
    const at = this.pointOf(event);
    if (this.pointers.size === 1) {
      // One finger stays after a pinch: it moves the photo from here.
      const [last] = [...this.pointers.values()];
      this.gesture = this.zoom().scale > 1 ? { kind: 'pan', last } : undefined;
      return;
    }
    this.gesture = undefined;
    const tap = this.tapStart;
    this.tapStart = undefined;
    if (tap && distance(tap.at, at) < TAP_SLOP && event.timeStamp - tap.time < TAP_MS) {
      this.onTap(at, event.timeStamp);
    } else if (gesture?.kind === 'swipe') {
      const dx = at.x - gesture.start.x;
      const dy = at.y - gesture.start.y;
      if (Math.abs(dx) >= SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy)) {
        this.go(dx < 0 ? 1 : -1);
      }
    }
  }

  onPointerCancel(event: PointerEvent): void {
    this.pointers.delete(event.pointerId);
    if (!this.pointers.size) {
      this.gesture = undefined;
      this.tapStart = undefined;
    }
  }

  private onTap(at: Point, time: number): void {
    const last = this.lastTap;
    if (last && time - last.time < TAP_MS * 1.5 && distance(last.at, at) < 3 * TAP_SLOP) {
      this.lastTap = undefined;
      const [view, photo] = this.sizes();
      this.zoom.set(toggleZoom(this.zoom(), at, view, photo));
    } else {
      this.lastTap = { at, time };
    }
  }

  private go(step: number): void {
    const index = this.index() + step;
    if (index >= 0 && index < this.list().length) {
      this.index.set(index);
      this.zoom.set(NO_ZOOM);
      this.natural = { width: 0, height: 0 };
    }
  }

  /** The pointer position relative to the center of the view. */
  private pointOf(event: PointerEvent): Point {
    const rect = this.stage().nativeElement.getBoundingClientRect();
    return { x: event.clientX - rect.left - rect.width / 2, y: event.clientY - rect.top - rect.height / 2 };
  }

  private sizes(): [Size, Size] {
    const { width, height } = this.stage().nativeElement.getBoundingClientRect();
    const view = { width, height };
    return [view, fittedSize(this.natural, view)];
  }
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function middle(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
