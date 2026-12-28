import type { PipeTransform } from '@angular/core';
import { Pipe } from '@angular/core';

/** `yyyy-mm-dd` in the app language, e.g. 31.12.2026 or 12/31/2026 (ADR-0027). */
export function formatDate(isoDate: string, language: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) {
    return isoDate;
  }
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return new Intl.DateTimeFormat(language, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'UTC',
  }).format(date);
}

/** A point in time in the app language, in the phone's time zone. */
export function formatDateTime(isoDateTime: string, language: string): string {
  const date = new Date(isoDateTime);
  if (Number.isNaN(date.getTime())) {
    return isoDateTime;
  }
  return new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

/** A balance in the app language; a currency code as unit gives the currency's decimal places, e.g. 12,50 EUR. */
export function formatBalance(balance: number, unit: string | undefined, language: string): string {
  const digits = currencyDigits(unit);
  const options = digits === undefined ? {} : { minimumFractionDigits: digits, maximumFractionDigits: digits };
  const number = new Intl.NumberFormat(language, options).format(balance);
  return unit ? `${number} ${unit}` : number;
}

function currencyDigits(unit: string | undefined): number | undefined {
  if (!unit || !/^[A-Z]{3}$/.test(unit) || !Intl.supportedValuesOf('currency').includes(unit)) {
    return undefined;
  }
  return new Intl.NumberFormat('en', { style: 'currency', currency: unit }).resolvedOptions().maximumFractionDigits;
}

/** `card.expiry | localDate: language` */
@Pipe({ name: 'localDate' })
export class LocalDatePipe implements PipeTransform {
  transform(isoDate: string, language: string): string {
    return formatDate(isoDate, language);
  }
}

/** `report.sentAt | localDateTime: language` */
@Pipe({ name: 'localDateTime' })
export class LocalDateTimePipe implements PipeTransform {
  transform(isoDateTime: string, language: string): string {
    return formatDateTime(isoDateTime, language);
  }
}

/** `card.balance | localBalance: card.balanceType : language` */
@Pipe({ name: 'localBalance' })
export class LocalBalancePipe implements PipeTransform {
  transform(balance: number, unit: string | undefined, language: string): string {
    return formatBalance(balance, unit, language);
  }
}
