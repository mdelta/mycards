import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { IonInput, ModalController } from '@ionic/angular';
import { TranslocoTestingModule } from '@jsverse/transloco';

import en from '../../../../assets/i18n/en.json';
import { EXPERIMENTAL_BARCODE_TYPES, RECOMMENDED_BARCODE_TYPES } from '../../../domain/model/barcode-type';

import type { BarcodeTypeChoice } from './barcode-type-picker.component';
import { BarcodeTypePickerComponent } from './barcode-type-picker.component';

describe('BarcodeTypePickerComponent', () => {
  let fixture: ComponentFixture<BarcodeTypePickerComponent>;
  let picker: BarcodeTypePickerComponent;
  const modal = { dismiss: vi.fn(async (_data?: unknown, _role?: string) => true) };

  async function setUp(selected: BarcodeTypeChoice = 'EAN_13'): Promise<HTMLElement> {
    await TestBed.configureTestingModule({
      imports: [
        BarcodeTypePickerComponent,
        TranslocoTestingModule.forRoot({
          langs: { en },
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
          preloadLangs: true,
        }),
      ],
      providers: [{ provide: ModalController, useValue: modal }],
    }).compileComponents();
    fixture = TestBed.createComponent(BarcodeTypePickerComponent);
    fixture.componentInstance.selected = selected;
    picker = fixture.componentInstance;
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const options = (element: HTMLElement): string[] =>
    [...element.querySelectorAll('[data-testid="barcode-type-option"]')].map((item) => item.textContent!.trim());

  beforeEach(() => modal.dismiss.mockClear());

  it('lists None, the recommended types, a line with the hint, then the experimental types', async () => {
    const element = await setUp();

    const names = options(element);
    expect(names).toHaveLength(1 + RECOMMENDED_BARCODE_TYPES.length + EXPERIMENTAL_BARCODE_TYPES.length);
    expect(names.slice(0, 4)).toEqual(['None', 'Aztec Code', 'Codabar', 'Code 39']);
    expect(names).toContain('GS1 DataBar Expanded');
    const children = [...element.querySelectorAll('ion-list > *')];
    const divider = element.querySelector('[data-testid="barcode-type-experimental"]')!;
    expect(divider.textContent).toContain(en.cardEditor.barcodeTypePicker.experimentalHint);
    const firstExperimental = children.findIndex(
      (child) => child.textContent!.trim() === picker.experimental()[0].name,
    );
    expect(children.indexOf(divider)).toBe(firstExperimental - 1);
    expect(children.findIndex((child) => child.textContent!.trim() === 'UPC-E')).toBeLessThan(firstExperimental);
  });

  it('marks the current type', async () => {
    const element = await setUp();

    const checked = [...element.querySelectorAll('[data-testid="barcode-type-option"]')].filter((item) =>
      item.querySelector('ion-icon'),
    );
    expect(checked.map((item) => item.textContent!.trim())).toEqual(['EAN-13']);
  });

  it('filters by name or id, ignoring case, spaces and dashes', async () => {
    const element = await setUp();

    picker.onInput(new CustomEvent('ionInput', { detail: { value: 'ean13' } }));
    fixture.detectChanges();
    expect(options(element)).toEqual(['EAN-13', 'EAN-13 Composite']);
    expect(element.querySelector('[data-testid="barcode-type-recommended"]')).not.toBeNull();

    picker.onInput(new CustomEvent('ionInput', { detail: { value: 'gs1_databar' } }));
    fixture.detectChanges();
    expect(element.querySelector('[data-testid="barcode-type-recommended"]')).toBeNull();
    expect(options(element).every((name) => name.startsWith('GS1 DataBar'))).toBe(true);

    picker.onInput(new CustomEvent('ionInput', { detail: { value: 'nothing like this' } }));
    fixture.detectChanges();
    expect(options(element)).toEqual([]);
    expect(element.textContent).toContain(en.cardEditor.barcodeTypePicker.noMatch);
  });

  it('returns the tapped type, or "" for None', async () => {
    const element = await setUp();
    const items = element.querySelectorAll<HTMLElement>('[data-testid="barcode-type-option"]');

    items[2].click();
    expect(modal.dismiss).toHaveBeenLastCalledWith('CODABAR', 'confirm');
    items[0].click();
    expect(modal.dismiss).toHaveBeenLastCalledWith('', 'confirm');
  });

  it('puts the cursor in the search field when the dialog is shown', async () => {
    await setUp();
    const setFocus = vi.spyOn(IonInput.prototype, 'setFocus').mockResolvedValue(undefined);

    await picker.ionViewDidEnter();

    expect(setFocus).toHaveBeenCalledTimes(1);
  });

  it('dismisses without a result on "Cancel"', async () => {
    await setUp();

    await picker.cancel();

    expect(modal.dismiss).toHaveBeenCalledWith(undefined, 'cancel');
  });
});
