import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';

import en from '../../../../assets/i18n/en.json';
import { aCard } from '../../../../testing/card-builder';
import { InMemoryCardRepository } from '../../../../testing/in-memory-card-repository';
import { InMemoryPhotoStore } from '../../../../testing/in-memory-photo-store';
import {
  CARD_REPOSITORY,
  PHOTO_STORE,
  PRESENTATION_MODE,
  cardServiceProvider,
} from '../../../infrastructure/providers';
import { PhotoViewer } from '../../photo-viewer/photo-viewer';

import { CardPhotosPage } from './card-photos.page';

describe('CardPhotosPage', () => {
  let fixture: ComponentFixture<CardPhotosPage>;
  const presentation = { enter: vi.fn(async () => undefined), exit: vi.fn(async () => undefined) };
  const viewer = { open: vi.fn(async () => undefined) };

  async function show(id: string): Promise<HTMLElement> {
    const repository = new InMemoryCardRepository([
      aCard({
        id: 'photos',
        storeName: 'Bakery',
        photos: [
          { id: 'i', role: 'icon' },
          { id: 'f', role: 'front' },
          { id: 'b', role: 'back' },
        ],
      }),
      aCard({ id: 'none' }),
    ]);
    await TestBed.configureTestingModule({
      imports: [
        CardPhotosPage,
        TranslocoTestingModule.forRoot({
          langs: { en },
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
          preloadLangs: true,
        }),
      ],
      providers: [
        provideRouter([]),
        { provide: CARD_REPOSITORY, useValue: repository },
        cardServiceProvider(),
        { provide: PRESENTATION_MODE, useValue: presentation },
        { provide: PhotoViewer, useValue: viewer },
        {
          provide: PHOTO_STORE,
          useValue: new InMemoryPhotoStore({ f: new Uint8Array([1]), b: new Uint8Array([2]), i: new Uint8Array([3]) }),
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(CardPhotosPage);
    fixture.componentRef.setInput('id', id);
    await fixture.componentInstance.ionViewWillEnter();
    for (let i = 0; i < 3; i++) {
      fixture.detectChanges();
      await fixture.whenStable();
    }
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => vi.clearAllMocks());

  it('shows the front and back photos, but not the icon image, with a bright screen', async () => {
    const element = await show('photos');

    const images = [...element.querySelectorAll('[data-testid="photo"]')];
    expect(images.map((img) => img.getAttribute('alt'))).toEqual(['Front of the card', 'Back of the card']);
    expect(images.map((img) => img.getAttribute('src'))).toEqual([
      'data:image/jpeg;base64,AQ==',
      'data:image/jpeg;base64,Ag==',
    ]);
    expect(element.querySelector('ion-title')?.textContent).toContain('Bakery');
    expect(presentation.enter).toHaveBeenCalled();

    fixture.componentInstance.ionViewWillLeave();
    expect(presentation.exit).toHaveBeenCalled();
  });

  it('opens the tapped photo full screen with the front and back photo', async () => {
    const element = await show('photos');

    (element.querySelectorAll('[data-testid="photo"]')[0].closest('button') as HTMLButtonElement).click();
    expect(viewer.open).toHaveBeenCalledWith(
      [
        { id: 'f', role: 'front' },
        { id: 'b', role: 'back' },
      ],
      0,
    );
  });

  it('explains a card without photos and an unknown card', async () => {
    expect((await show('none')).textContent).toContain('This card has no photos.');
    TestBed.resetTestingModule();
    expect((await show('missing')).textContent).toContain('This card does not exist.');
  });
});
