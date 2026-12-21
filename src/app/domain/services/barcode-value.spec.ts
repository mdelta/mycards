import type { RecommendedBarcodeType } from '../model/barcode-type';
import { RECOMMENDED_BARCODE_TYPES } from '../model/barcode-type';

import { barcodeValueOf, isStandardCode39, isValidBarcodeValue } from './barcode-value';

const VALID: Record<RecommendedBarcodeType, string[]> = {
  AZTEC: ['Müller €', 'x'],
  CODABAR: ['A123456B', 'c40156d', '1234-5678'],
  CODE_39: ['ABC-123', 'A B.$/+%', 'testnew2', 'a_b!'],
  CODE_93: ['ABC', 'abc 123!'],
  CODE_128: ['Hello 123', '~{}'],
  DATA_MATRIX: ['Müller €'],
  EAN_8: ['9638507', '96385074'],
  EAN_13: ['590123412345', '5901234123457', '4006381333931'],
  ITF: ['12', '12345678'],
  PDF_417: ['Müller €'],
  QR_CODE: ['https://example.com/?a=1'],
  UPC_A: ['03600029145', '036000291452'],
  UPC_E: ['0123456', '01234565', '1234567', '04252614', '02345673', '01200003', '01230004', '01234531', '01234543'],
};

const INVALID: Record<RecommendedBarcodeType, string[]> = {
  AZTEC: [''],
  CODABAR: ['A12', '12E34', 'A12 3B'],
  CODE_39: ['Müller', 'tab\t'],
  CODE_93: ['Müller', 'tab\t'],
  CODE_128: ['Müller', 'line\n'],
  DATA_MATRIX: [''],
  EAN_8: ['963850', '96385075', '963850A'],
  EAN_13: ['59012341234', '5901234123458', '59012341234570'],
  ITF: ['1234567', '12a4'],
  PDF_417: [''],
  QR_CODE: [''],
  UPC_A: ['0360002914', '036000291453'],
  UPC_E: ['123456', '2123456', '01234567', '012345678'],
};

describe('isValidBarcodeValue', () => {
  describe.each(RECOMMENDED_BARCODE_TYPES)('%s', (type) => {
    it.each(VALID[type])('accepts %j', (value) => expect(isValidBarcodeValue(type, value)).toBe(true));
    it.each(INVALID[type])('rejects %j', (value) => expect(isValidBarcodeValue(type, value)).toBe(false));
  });

  it('leaves experimental types to the renderer and only requires a value', () => {
    expect(isValidBarcodeValue('GS1_128', 'anything')).toBe(true);
    expect(isValidBarcodeValue('GS1_128', '')).toBe(false);
  });
});

describe('Code 39 length', () => {
  it.each([
    ['A'.repeat(500), 'A'.repeat(501)],
    ['a'.repeat(250), 'a'.repeat(251)],
    [`a${'$'.repeat(249)}`, `a${'$'.repeat(250)}`],
  ])('accepts at most 500 encoded symbols', (longest, tooLong) => {
    expect(isValidBarcodeValue('CODE_39', longest)).toBe(true);
    expect(isValidBarcodeValue('CODE_39', tooLong)).toBe(false);
  });
});

describe('isStandardCode39', () => {
  it('needs Code 39 extended only for characters outside standard Code 39', () => {
    expect(isStandardCode39('A B-1.$/+%')).toBe(true);
    expect(isStandardCode39('testnew2')).toBe(false);
  });
});

describe('barcodeValueOf', () => {
  it('prefers the barcode value and falls back to the card ID', () => {
    expect(barcodeValueOf({ cardId: '1', barcodeValue: '2' })).toBe('2');
    expect(barcodeValueOf({ cardId: '1' })).toBe('1');
  });
});
