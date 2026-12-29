import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { ModalController } from '@ionic/angular';
import { TranslocoTestingModule } from '@jsverse/transloco';

import en from '../../../assets/i18n/en.json';
import { InMemoryPhotoStore } from '../../../testing/in-memory-photo-store';
import { PHOTO_STORE } from '../../infrastructure/providers';

import { PhotoViewerComponent } from './photo-viewer.component';

describe('PhotoViewerComponent', () => {
  let fixture: ComponentFixture<PhotoViewerComponent>;
  let viewer: PhotoViewerComponent;
  let element: HTMLElement;
  let time = 0;
  const modal = { dismiss: vi.fn(async () => true) };

  async function open(start: number): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [
        PhotoViewerComponent,
        TranslocoTestingModule.forRoot({
          langs: { en },
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
          preloadLangs: true,
        }),
      ],
      providers: [
        { provide: ModalController, useValue: modal },
        { provide: PHOTO_STORE, useValue: new InMemoryPhotoStore({ f: new Uint8Array([1]), b: new Uint8Array([2]) }) },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(PhotoViewerComponent);
    viewer = fixture.componentInstance;
    viewer.photos = [
      { id: 'f', role: 'front' },
      { id: 'b', role: 'back' },
    ];
    viewer.start = start;
    element = fixture.nativeElement as HTMLElement;
    for (let i = 0; i < 3; i++) {
      fixture.detectChanges();
      await fixture.whenStable();
    }
    fixture.detectChanges();
  }

  function pointer(id: number, x: number, y = 0): PointerEvent {
    return { pointerId: id, clientX: x, clientY: y, timeStamp: time, target: {} } as unknown as PointerEvent;
  }

  function swipe(dx: number, dy = 0): void {
    viewer.onPointerDown(pointer(1, 200, 200));
    time += 100;
    viewer.onPointerMove(pointer(1, 200 + dx, 200 + dy));
    viewer.onPointerUp(pointer(1, 200 + dx, 200 + dy));
    time += 1000;
    fixture.detectChanges();
  }

  function tap(x = 100): void {
    viewer.onPointerDown(pointer(1, x));
    time += 50;
    viewer.onPointerUp(pointer(1, x));
    time += 100;
  }

  const shown = (): string | null | undefined =>
    element.querySelector('[data-testid="viewer-photo"]')?.getAttribute('alt');
  const count = (): string | undefined => element.querySelector('[data-testid="photo-count"]')?.textContent?.trim();

  beforeEach(() => vi.clearAllMocks());

  it('shows the tapped photo with its position', async () => {
    await open(1);

    expect(shown()).toBe('Back of the card');
    expect(element.querySelector('img')?.getAttribute('src')).toBe('data:image/jpeg;base64,Ag==');
    expect(count()).toBe('2 of 2');
  });

  it('switches photos by swiping and stops at the first and last photo', async () => {
    await open(0);

    swipe(-100);
    expect(shown()).toBe('Back of the card');
    expect(count()).toBe('2 of 2');
    swipe(-100);
    expect(count()).toBe('2 of 2');

    swipe(30);
    swipe(80, 120);
    expect(count()).toBe('2 of 2');

    swipe(100);
    expect(count()).toBe('1 of 2');
  });

  it('zooms in and out with a double tap and does not switch photos while zoomed', async () => {
    await open(0);

    tap();
    expect(viewer.zoom().scale).toBe(1);
    tap();
    expect(viewer.zoom().scale).toBe(2.5);
    fixture.detectChanges();
    expect(element.querySelector('img')?.style.transform).toContain('scale(2.5)');

    swipe(-100);
    expect(count()).toBe('1 of 2');

    tap();
    tap();
    expect(viewer.zoom().scale).toBe(1);
  });

  it('zooms with two fingers up to 5 times', async () => {
    await open(0);

    viewer.onPointerDown(pointer(1, 100));
    viewer.onPointerDown(pointer(2, 200));
    viewer.onPointerMove(pointer(2, 300));
    expect(viewer.zoom().scale).toBe(2);
    viewer.onPointerMove(pointer(2, 2000));
    expect(viewer.zoom().scale).toBe(5);
    viewer.onPointerUp(pointer(2, 2000));
    viewer.onPointerUp(pointer(1, 100));

    swipe(-100);
    expect(count()).toBe('1 of 2');
  });

  it('keeps a zoomed photo within the screen after a rotation', async () => {
    await open(0);
    viewer.zoom.set({ scale: 3, x: 500, y: -500 });

    window.dispatchEvent(new Event('resize'));
    expect(viewer.zoom()).toEqual({ scale: 3, x: 0, y: 0 });
  });

  it('closes with the close button', async () => {
    await open(0);

    (element.querySelector('[data-testid="close-viewer"]') as HTMLElement).click();
    expect(modal.dismiss).toHaveBeenCalled();
  });

  it('shows no position for a single photo', async () => {
    await open(0);
    viewer.photos = [{ id: 'f', role: 'front' }];
    fixture.detectChanges();

    expect(count()).toBeUndefined();
  });
});
