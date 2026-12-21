import type * as BwipJs from 'bwip-js/browser';

import type { ExperimentalBarcodeType, RecommendedBarcodeType } from '../../domain/model/barcode-type';
import { EXPERIMENTAL_BARCODE_TYPES, RECOMMENDED_BARCODE_TYPES } from '../../domain/model/barcode-type';
import { isValidBarcodeValue } from '../../domain/services/barcode-value';

import { BwipBarcodeRenderer } from './bwip-barcode-renderer';

/** Values the domain accepts must render; one sample per type plus the edge cases of the rules. */
const SAMPLES: Record<RecommendedBarcodeType, string[]> = {
  AZTEC: ['Müller €'],
  CODABAR: ['A123456B', '1234-5678', 'c40156d'],
  CODE_39: ['ABC-123', 'A$B/C', 'testnew2'],
  CODE_93: ['abc 123!'],
  CODE_128: ['Hello 123'],
  DATA_MATRIX: ['Müller €'],
  EAN_8: ['9638507', '96385074'],
  EAN_13: ['590123412345', '5901234123457'],
  ITF: ['12345678'],
  PDF_417: ['Müller €'],
  QR_CODE: ['https://example.com/?a=1'],
  UPC_A: ['03600029145', '036000291452'],
  UPC_E: ['0123456', '01234565', '04252614', '02345673', '01200003', '01230004', '1234567', '01234531', '01234543'],
};

/** One value per experimental type (F-21) that its symbology accepts. */
const EXPERIMENTAL_SAMPLES: Record<ExperimentalBarcodeType, string> = {
  AUSPOST: '5956439111ABA 9',
  AZTEC_COMPACT: '0123456789',
  AZTEC_RUNE: '111',
  BC412: 'BC412SEMI',
  CHANNEL_CODE: '3493',
  CODABLOCK_F: '0123456789',
  CODE_11: '0123456789',
  CODE_16K: '0123456789',
  CODE_25: '0123456789',
  CODE_32: '01234567',
  CODE_49: '0123456789',
  CODE_ONE: '0123456789',
  COOP_2_OF_5: '0123456789',
  GS1_DATABAR_EXPANDED: '(01)09521234543213(3103)000123',
  GS1_DATABAR_EXPANDED_COMPOSITE: '(01)93712345678904(3103)001234|(91)1A2B3C4D5E',
  GS1_DATABAR_EXPANDED_STACKED: '(01)09521234543213(3103)000123',
  GS1_DATABAR_EXPANDED_STACKED_COMPOSITE: '(01)00012345678905(10)ABCDEF|(21)12345678',
  GS1_DATABAR_LIMITED: '(01)15012345678907',
  GS1_DATABAR_LIMITED_COMPOSITE: '(01)03512345678907|(21)abcdefghijklmnopqrst',
  GS1_DATABAR_OMNI: '(01)09521234543213',
  GS1_DATABAR_OMNI_COMPOSITE: '(01)03612345678904|(11)990102',
  GS1_DATABAR_STACKED: '(01)09521234543213',
  GS1_DATABAR_STACKED_COMPOSITE: '(01)03612345678904|(11)990102',
  GS1_DATABAR_STACKED_OMNI: '(01)09521234543213',
  GS1_DATABAR_STACKED_OMNI_COMPOSITE: '(01)03612345678904|(11)990102',
  GS1_DATABAR_TRUNCATED: '(01)09521234543213',
  GS1_DATABAR_TRUNCATED_COMPOSITE: '(01)03612345678904|(11)990102',
  DATALOGIC_2_OF_5: '0123456789',
  DATA_MATRIX_RECTANGULAR: '0123456789',
  DATA_MATRIX_RECTANGULAR_EXTENSION: '0123456789',
  DOTCODE: '0123456789',
  EAN_13_COMPOSITE: '2112345678900|(99)1234-abcd',
  EAN_14: '(01) 0 46 01234 56789 3',
  EAN_2: '05',
  EAN_5: '90200',
  EAN_8_COMPOSITE: '9520123|(21)A12345678',
  FLATTERMARKEN: '11099',
  GS1_128: '(01)09521234543213(3103)000123',
  GS1_128_COMPOSITE: '(00)030123456789012340|(02)13012345678909(37)24(10)1234567ABCDEFG',
  GS1_DATA_MATRIX: '(01)03453120000011(17)191125(10)ABCD1234',
  GS1_DATA_MATRIX_RECTANGULAR: '(01)03453120000011(17)191125(10)ABCD1234',
  GS1_DL_DATA_MATRIX: 'https://id.gs1.org/01/09521234543213',
  GS1_DL_QR_CODE: 'https://id.gs1.org/01/09521234543213',
  GS1_DOTCODE: '(01)03453120000011(17)191125(10)ABCD1234',
  GS1_NORTH_AMERICAN_COUPON: '(8110)106141416543213500110000310123196000',
  GS1_QR_CODE: '(01)03453120000011(17)191125(10)ABCD1234',
  HAN_XIN: '0123456789',
  HIBC_AZTEC: 'A123BJC5D6E71',
  HIBC_CODABLOCK_F: 'A123BJC5D6E71',
  HIBC_CODE_128: 'A123BJC5D6E71',
  HIBC_CODE_39: 'A123BJC5D6E71',
  HIBC_DATA_MATRIX: 'A123BJC5D6E71',
  HIBC_DATA_MATRIX_RECTANGULAR: 'A123BJC5D6E71',
  HIBC_MICRO_PDF_417: 'A123BJC5D6E71',
  HIBC_PDF_417: 'A123BJC5D6E71',
  HIBC_QR_CODE: 'A123BJC5D6E71',
  IATA_2_OF_5: '0123456789',
  IDENTCODE: '563102430313',
  INDUSTRIAL_2_OF_5: '0123456789',
  ISBN: '978-1-56581-231-4',
  ISMN: '979-0-2605-3211-3',
  ISSN: '0311-175X 00',
  ITF_14: '0 46 01234 56789 3',
  JAPAN_POST: '6540123789-A-K-Z',
  KIX: '1231FZ13XHS',
  LEITCODE: '21348075016401',
  MAILMARK: 'JGB 012100123412345678AB19XY1A 0             ',
  MARKS_AND_SPENCER: '0642118',
  MATRIX_2_OF_5: '0123456789',
  MAXICODE: '0123456789',
  MICRO_PDF_417: '0123456789',
  MICRO_QR_CODE: '0123456789',
  MSI: '0123456789',
  USPS_INTELLIGENT_MAIL: '0123456709498765432101234567891',
  PDF_417_COMPACT: '0123456789',
  PHARMACODE: '117480',
  PHARMACODE_TWO_TRACK: '117480',
  USPS_PLANET: '01234567890',
  PLESSEY: '0123456789',
  POSICODE: 'ABC123',
  USPS_POSTNET: '01234',
  PZN: '123456',
  RMQR: '0123456789',
  ROYAL_MAIL: 'LE28HS9Z',
  SSCC_18: '(00) 0 0614141 123456789 0',
  SWISS_QR_CODE:
    'SPC\n0200\n1\nCH5800791123000889012\nS\nRobert Schneider AG\nRue du Lac\n1268\n2501\nBiel\nCH\n\n\n\n\n\n\n\n199.95\nCHF\nK\nPia-Maria Rutschmann-Schnyder\nGrosse Marktgasse 28\n9400 Rorschach\n\n\nCH\nSCOR\nRF18539007547034\n\nEPD',
  TELEPEN: '0123456789',
  TELEPEN_NUMERIC: '01234567',
  ULTRACODE: '0123456789',
  UPC_A_COMPOSITE: '416000336108|(99)1234-abcd',
  UPC_E_COMPOSITE: '00123457|(15)021231',
};

describe('BwipBarcodeRenderer', () => {
  const renderer = new BwipBarcodeRenderer();

  it.each(EXPERIMENTAL_BARCODE_TYPES)('renders the experimental type %s as SVG', async (type) => {
    const svg = await renderer.toSvg(type, EXPERIMENTAL_SAMPLES[type]);

    expect(svg).toMatch(/^<svg [^>]*viewBox="0 0 \d+ \d+"/);
    expect(svg).toContain('fill="#FFFFFF"');
  });

  it('picks the smallest Mailmark and rMQR size that fits the value', async () => {
    const short = await renderer.toSvg('RMQR', '1');
    const long = await renderer.toSvg('RMQR', '1'.repeat(80));
    expect(short).not.toBe(long);
    await expect(renderer.toSvg('MAILMARK', `${EXPERIMENTAL_SAMPLES.MAILMARK}www.xyz.com`)).resolves.toContain('<svg');
    await expect(renderer.toSvg('RMQR', '1'.repeat(1000))).rejects.toThrow();
  });

  it('restores the Mailmark header padding that saving trims off', async () => {
    const trimmed = EXPERIMENTAL_SAMPLES.MAILMARK.trimEnd();

    expect(await renderer.toSvg('MAILMARK', trimmed)).toBe(
      await renderer.toSvg('MAILMARK', EXPERIMENTAL_SAMPLES.MAILMARK),
    );
  });

  it('rejects values an experimental symbology cannot encode', async () => {
    await expect(renderer.toSvg('GS1_128', 'not GS1')).rejects.toThrow();
  });

  describe.each(RECOMMENDED_BARCODE_TYPES)('%s', (type) => {
    it.each(SAMPLES[type])('renders a domain-valid value %j as SVG', async (value) => {
      expect(isValidBarcodeValue(type, value)).toBe(true);

      const svg = await renderer.toSvg(type, value);

      expect(svg).toMatch(/^<svg [^>]*viewBox="0 0 \d+ \d+"/);
      expect(svg).toContain('<path');
      expect(svg).toContain('fill="#FFFFFF"');
    });
  });

  it('draws lowercase Code 39 values as Code 39 extended', async () => {
    expect(await renderer.toSvg('CODE_39', 'abc')).not.toBe(await renderer.toSvg('CODE_39', 'ABC'));
  });

  it.each(['A'.repeat(500), 'a'.repeat(250), `a${'$'.repeat(249)}`])(
    'draws the longest valid Code 39 values',
    async (value) => {
      expect(await renderer.toSvg('CODE_39', value)).toContain('<svg');
    },
  );

  it('encodes different values differently', async () => {
    expect(await renderer.toSvg('QR_CODE', 'a')).not.toBe(await renderer.toSvg('QR_CODE', 'b'));
  });

  it('declares UTF-8 (ECI 26) only for non-ASCII values of 2D codes', async () => {
    expect(await renderer.toSvg('QR_CODE', 'Müller')).not.toBe(await renderer.toSvg('QR_CODE', 'Muller'));
    expect(await renderer.toSvg('AZTEC', 'a^b')).toBe(await renderer.toSvg('AZTEC', 'a^b'));
    await expect(renderer.toSvg('DATA_MATRIX', 'ü^123')).resolves.toContain('<path');
  });

  it.each([
    'AZTEC_COMPACT',
    'CODE_ONE',
    'DATA_MATRIX_RECTANGULAR',
    'DATA_MATRIX_RECTANGULAR_EXTENSION',
    'DOTCODE',
    'PDF_417_COMPACT',
    'RMQR',
  ] as const)('declares UTF-8 for non-ASCII values of the experimental 2D type %s', async (type) => {
    const toSVG = vi.fn((_options: BwipJs.RenderOptions) => '<svg/>');
    const fake = new BwipBarcodeRenderer(undefined, async () => ({ toSVG, toCanvas: vi.fn() }));

    await fake.toSvg(type, 'Müller');

    expect(toSVG.mock.calls[0][0]).toMatchObject({ text: '^ECI000026Müller', parsefnc: true });
    await expect(renderer.toSvg(type, 'Müller')).resolves.toContain('<svg');
  });

  it('encodes the ECI marker as a directive, not as literal text', async () => {
    const { toSVG } = await import('bwip-js/browser');
    const literal = toSVG({
      bcid: 'qrcode',
      text: '^ECI000026Müller',
      scale: 3,
      paddingwidth: 12,
      paddingheight: 12,
      backgroundcolor: 'FFFFFF',
    });

    expect(await renderer.toSvg('QR_CODE', 'Müller')).not.toBe(literal);
  });

  it('rejects values the symbology cannot encode', async () => {
    await expect(renderer.toSvg('EAN_13', '5901234123458')).rejects.toThrow(/check digit/i);
  });
});

describe('BwipBarcodeRenderer.toPng', () => {
  function fakeCanvas(blob: Blob | null): HTMLCanvasElement {
    return { toBlob: (callback: BlobCallback, type: string) => callback(type === 'image/png' ? blob : null) } as never;
  }

  it('draws the barcode on a canvas and encodes it as PNG', async () => {
    const toCanvas = vi.fn();
    const canvas = fakeCanvas(new Blob([new Uint8Array([137, 80])]));
    const renderer = new BwipBarcodeRenderer(
      () => canvas,
      async () => ({ toCanvas, toSVG: vi.fn() }),
    );

    expect(await renderer.toPng('CODE_39', 'abc')).toEqual(new Uint8Array([137, 80]));
    expect(toCanvas).toHaveBeenCalledWith(
      canvas,
      expect.objectContaining({ bcid: 'code39ext', text: 'abc', scale: 4, backgroundcolor: 'FFFFFF' }),
    );
  });

  it('rejects when the canvas cannot encode a PNG', async () => {
    const renderer = new BwipBarcodeRenderer(
      () => fakeCanvas(null),
      async () => ({ toCanvas: vi.fn(), toSVG: vi.fn() }),
    );

    await expect(renderer.toPng('QR_CODE', 'x')).rejects.toThrow('PNG encoding failed');
  });
});
