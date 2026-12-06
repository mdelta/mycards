import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { IonInput, ModalController } from '@ionic/angular';
import { TranslocoTestingModule } from '@jsverse/transloco';

import en from '../../../../assets/i18n/en.json';
import type { Tag } from '../../../domain/model/card';

import { TagPickerComponent } from './tag-picker.component';

describe('TagPickerComponent', () => {
  let fixture: ComponentFixture<TagPickerComponent>;
  let picker: TagPickerComponent;
  const modal = { dismiss: vi.fn(async (_data?: unknown, _role?: string) => true) };
  const TAGS: Tag[] = [
    { id: 't1', name: 'Food' },
    { id: 't2', name: 'Fuel' },
    { id: 't3', name: 'Travel' },
  ];

  async function setUp(tags: Tag[] = TAGS, selected: string[] = ['t3']): Promise<HTMLElement> {
    await TestBed.configureTestingModule({
      imports: [
        TagPickerComponent,
        TranslocoTestingModule.forRoot({
          langs: { en },
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
          preloadLangs: true,
        }),
      ],
      providers: [{ provide: ModalController, useValue: modal }],
    }).compileComponents();
    fixture = TestBed.createComponent(TagPickerComponent);
    fixture.componentRef.setInput('tags', tags);
    fixture.componentRef.setInput('selected', selected);
    picker = fixture.componentInstance;
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const options = (element: HTMLElement): string[] =>
    [...element.querySelectorAll('[data-testid="tag-picker-option"]')].map((o) => o.textContent?.trim() ?? '');

  const type = (value: string): void => {
    picker.onInput(new CustomEvent('ionInput', { detail: { value } }));
    fixture.detectChanges();
  };

  beforeEach(() => vi.clearAllMocks());

  it('lists all tags with the assigned ones checked', async () => {
    const element = await setUp();

    expect(options(element)).toEqual(['Food', 'Fuel', 'Travel']);
    expect(TAGS.map((tag) => picker.isSelected(tag))).toEqual([false, false, true]);
  });

  it('filters the tags by the typed name, ignoring case', async () => {
    const element = await setUp();

    type('fu');

    expect(options(element)).toEqual(['Fuel']);
    expect(element.querySelector('[data-testid="tag-picker-create"]')?.textContent).toContain('Create tag "fu"');
  });

  it('offers no "Create tag" for a name that already exists', async () => {
    const element = await setUp();

    type(' food ');

    expect(options(element)).toEqual(['Food']);
    expect(element.querySelector('[data-testid="tag-picker-create"]')).toBeNull();
  });

  it('says so when no tag matches and nothing is typed to create', async () => {
    const element = await setUp([], []);

    expect(element.textContent).toContain('No tags yet. Type a name to create one.');
  });

  it('returns the checked tags and the new names on "Done"', async () => {
    const element = await setUp();
    picker.toggle(TAGS[0], true);
    picker.toggle(TAGS[2], false);
    type('Drugstore');
    picker.create();
    fixture.detectChanges();

    expect(picker.query()).toBe('');
    expect(options(element)).toEqual(['Drugstore', 'Food', 'Fuel', 'Travel']);
    await picker.done();

    expect(modal.dismiss).toHaveBeenCalledWith({ tagIds: ['t1'], newNames: ['Drugstore'] }, 'confirm');
  });

  it('puts the cursor in the name field when the dialog is shown', async () => {
    await setUp();
    const setFocus = vi.spyOn(IonInput.prototype, 'setFocus').mockResolvedValue(undefined);

    await picker.ionViewDidEnter();

    expect(setFocus).toHaveBeenCalledTimes(1);
  });

  it('drops a new tag that is unchecked again', async () => {
    await setUp();
    type('Drugstore');
    picker.create();
    picker.removeNew('Drugstore');

    await picker.done();

    expect(modal.dismiss).toHaveBeenCalledWith({ tagIds: ['t3'], newNames: [] }, 'confirm');
  });

  it('dismisses without a result on "Cancel"', async () => {
    await setUp();

    await picker.cancel();

    expect(modal.dismiss).toHaveBeenCalledWith(undefined, 'cancel');
  });
});
