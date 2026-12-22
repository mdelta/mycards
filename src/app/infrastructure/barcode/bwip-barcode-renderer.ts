import type * as BwipJs from 'bwip-js/browser';

import type { BarcodeType } from '../../domain/model/barcode-type';
import type { BarcodeRenderer } from '../../domain/ports/barcode-renderer';
import { isStandardCode39 } from '../../domain/services/barcode-value';

/** bwip-js symbology names for the ADR-0017 types: recommended first, then experimental (F-21). */
const BCID: Record<BarcodeType, string> = {
  AZTEC: 'azteccode',
  CODABAR: 'rationalizedCodabar',
  CODE_39: 'code39',
  CODE_93: 'code93ext',
  CODE_128: 'code128',
  DATA_MATRIX: 'datamatrix',
  EAN_8: 'ean8',
  EAN_13: 'ean13',
  ITF: 'interleaved2of5',
  PDF_417: 'pdf417',
  QR_CODE: 'qrcode',
  UPC_A: 'upca',
  UPC_E: 'upce',
  AUSPOST: 'auspost',
  AZTEC_RUNE: 'aztecrune',
  BC412: 'bc412',
  CHANNEL_CODE: 'channelcode',
  CODABLOCK_F: 'codablockf',
  CODE_11: 'code11',
  CODE_16K: 'code16k',
  CODE_25: 'code2of5',
  CODE_49: 'code49',
  CODE_ONE: 'codeone',
  AZTEC_COMPACT: 'azteccodecompact',
  PDF_417_COMPACT: 'pdf417compact',
  COOP_2_OF_5: 'coop2of5',
  DATA_MATRIX_RECTANGULAR: 'datamatrixrectangular',
  DATA_MATRIX_RECTANGULAR_EXTENSION: 'datamatrixrectangularextension',
  DATALOGIC_2_OF_5: 'datalogic2of5',
  IDENTCODE: 'identcode',
  LEITCODE: 'leitcode',
  DOTCODE: 'dotcode',
  EAN_13_COMPOSITE: 'ean13composite',
  EAN_14: 'ean14',
  EAN_2: 'ean2',
  EAN_5: 'ean5',
  EAN_8_COMPOSITE: 'ean8composite',
  FLATTERMARKEN: 'flattermarken',
  GS1_DATA_MATRIX: 'gs1datamatrix',
  GS1_DATA_MATRIX_RECTANGULAR: 'gs1datamatrixrectangular',
  GS1_DATABAR_EXPANDED: 'databarexpanded',
  GS1_DATABAR_EXPANDED_COMPOSITE: 'databarexpandedcomposite',
  GS1_DATABAR_EXPANDED_STACKED: 'databarexpandedstacked',
  GS1_DATABAR_EXPANDED_STACKED_COMPOSITE: 'databarexpandedstackedcomposite',
  GS1_DATABAR_LIMITED: 'databarlimited',
  GS1_DATABAR_LIMITED_COMPOSITE: 'databarlimitedcomposite',
  GS1_DATABAR_OMNI: 'databaromni',
  GS1_DATABAR_OMNI_COMPOSITE: 'databaromnicomposite',
  GS1_DATABAR_STACKED: 'databarstacked',
  GS1_DATABAR_STACKED_COMPOSITE: 'databarstackedcomposite',
  GS1_DATABAR_STACKED_OMNI: 'databarstackedomni',
  GS1_DATABAR_STACKED_OMNI_COMPOSITE: 'databarstackedomnicomposite',
  GS1_DATABAR_TRUNCATED: 'databartruncated',
  GS1_DATABAR_TRUNCATED_COMPOSITE: 'databartruncatedcomposite',
  GS1_DL_DATA_MATRIX: 'gs1dldatamatrix',
  GS1_DL_QR_CODE: 'gs1dlqrcode',
  GS1_DOTCODE: 'gs1dotcode',
  GS1_NORTH_AMERICAN_COUPON: 'gs1northamericancoupon',
  GS1_QR_CODE: 'gs1qrcode',
  GS1_128: 'gs1-128',
  GS1_128_COMPOSITE: 'gs1-128composite',
  HAN_XIN: 'hanxin',
  HIBC_AZTEC: 'hibcazteccode',
  HIBC_CODABLOCK_F: 'hibccodablockf',
  HIBC_CODE_128: 'hibccode128',
  HIBC_CODE_39: 'hibccode39',
  HIBC_DATA_MATRIX: 'hibcdatamatrix',
  HIBC_DATA_MATRIX_RECTANGULAR: 'hibcdatamatrixrectangular',
  HIBC_MICRO_PDF_417: 'hibcmicropdf417',
  HIBC_PDF_417: 'hibcpdf417',
  HIBC_QR_CODE: 'hibcqrcode',
  IATA_2_OF_5: 'iata2of5',
  INDUSTRIAL_2_OF_5: 'industrial2of5',
  ISBN: 'isbn',
  ISMN: 'ismn',
  ISSN: 'issn',
  CODE_32: 'code32',
  ITF_14: 'itf14',
  JAPAN_POST: 'japanpost',
  MARKS_AND_SPENCER: 'mands',
  MATRIX_2_OF_5: 'matrix2of5',
  MAXICODE: 'maxicode',
  MICRO_QR_CODE: 'microqrcode',
  MICRO_PDF_417: 'micropdf417',
  MSI: 'msi',
  PHARMACODE: 'pharmacode',
  PZN: 'pzn',
  PLESSEY: 'plessey',
  POSICODE: 'posicode',
  RMQR: 'rectangularmicroqrcode',
  KIX: 'kix',
  ROYAL_MAIL: 'royalmail',
  MAILMARK: 'mailmark',
  SSCC_18: 'sscc18',
  SWISS_QR_CODE: 'swissqrcode',
  TELEPEN: 'telepen',
  TELEPEN_NUMERIC: 'telepennumeric',
  PHARMACODE_TWO_TRACK: 'pharmacode2',
  ULTRACODE: 'ultracode',
  UPC_A_COMPOSITE: 'upcacomposite',
  UPC_E_COMPOSITE: 'upcecomposite',
  USPS_INTELLIGENT_MAIL: 'onecode',
  USPS_PLANET: 'planet',
  USPS_POSTNET: 'postnet',
};

/** Symbol sizes tried in order for types that need one; the first that fits the value is used. */
const RMQR_VERSIONS = [7, 9, 11, 13, 15, 17].flatMap((rows) =>
  [27, 43, 59, 77, 99, 139].filter((cols) => cols > 27 || rows >= 11).map((cols) => `R${rows}x${cols}`),
);
/** bwip-js options not in its `RenderOptions` type, e.g. `version`. */
type SizeOption = Record<string, string>;
const SIZE_OPTIONS: Partial<Record<BarcodeType, SizeOption[]>> = {
  MAILMARK: ['7', '9', '29'].map((type) => ({ type })),
  RMQR: RMQR_VERSIONS.map((version) => ({ version })),
};

type Bwip = Pick<typeof BwipJs, 'toSVG' | 'toCanvas'>;

/** Pixels per barcode module in PNG images; the lock screen scales them up without smoothing. */
const PNG_SCALE = 4;

/**
 * Offline barcode drawing with bwip-js (ADR-0017). bwip-js is about 1 MB, so it is loaded on the
 * first render instead of with the app start (quality goal 1).
 */
export class BwipBarcodeRenderer implements BarcodeRenderer {
  private bwip?: Promise<Bwip>;

  constructor(
    private readonly createCanvas: () => HTMLCanvasElement = () => document.createElement('canvas'),
    private readonly load: () => Promise<Bwip> = () => import('bwip-js/browser'),
  ) {}

  async toSvg(type: BarcodeType, value: string): Promise<string> {
    const { toSVG } = await this.library();
    return withSize(type, (size) => toSVG({ ...options(type, value), ...size, scale: 3 } as BwipJs.RenderOptions));
  }

  async toPng(type: BarcodeType, value: string): Promise<Uint8Array> {
    const { toCanvas } = await this.library();
    const canvas = this.createCanvas();
    withSize(type, (size) =>
      toCanvas(canvas, { ...options(type, value), ...size, scale: PNG_SCALE } as BwipJs.RenderOptions),
    );
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) {
      throw new Error('PNG encoding failed');
    }
    return new Uint8Array(await blob.arrayBuffer());
  }

  private library(): Promise<Bwip> {
    this.bwip ??= this.load();
    return this.bwip;
  }
}

/** Draws with the first size that fits; rethrows the last error if none does. */
function withSize<T>(type: BarcodeType, draw: (size: SizeOption) => T): T {
  const sizes = SIZE_OPTIONS[type] ?? [{}];
  for (const size of sizes.slice(0, -1)) {
    try {
      return draw(size);
    } catch {
      // Too small for the value: try the next size.
    }
  }
  return draw(sizes[sizes.length - 1]);
}

function options(type: BarcodeType, value: string): BwipJs.RenderOptions {
  return {
    bcid: type === 'CODE_39' && !isStandardCode39(value) ? 'code39ext' : BCID[type],
    ...encode(type, value),
    // Quiet zone: about 12 modules for linear codes, 6 for 2D codes (points at scale 1).
    paddingwidth: 12,
    paddingheight: 12,
    backgroundcolor: 'FFFFFF',
  };
}

const ECI_TYPES: ReadonlySet<BarcodeType> = new Set([
  'AZTEC',
  'AZTEC_COMPACT',
  'CODE_ONE',
  'DATA_MATRIX',
  'DATA_MATRIX_RECTANGULAR',
  'DATA_MATRIX_RECTANGULAR_EXTENSION',
  'DOTCODE',
  'PDF_417',
  'PDF_417_COMPACT',
  'QR_CODE',
  'RMQR',
]);

const MAILMARK_HEADER_LENGTH = 45;

/** Text and parse flag for bwip-js. */
function encode(type: BarcodeType, value: string): { text: string; parsefnc?: boolean } {
  if (type === 'CODABAR') {
    const upper = value.toUpperCase();
    return { text: /^[A-D]/.test(upper) ? upper : `A${upper}A` };
  }
  if (type === 'MAILMARK') {
    // The fixed header is 45 characters and ends in spaces, which saving trims off.
    return { text: value.padEnd(MAILMARK_HEADER_LENGTH) };
  }
  if (ECI_TYPES.has(type) && /[\u0080-\uFFFF]/.test(value)) {
    // bwip-js encodes text as UTF-8; ECI 26 tells readers so instead of letting them assume ISO-8859-1.
    // With `parsefnc` a `^` starts a function character, so a literal `^` is written as `^^`.
    return { text: `^ECI000026${value.replaceAll('^', '^^')}`, parsefnc: true };
  }
  return { text: value };
}
