// All reading and writing of bookings goes through this file.

import { randomInt } from 'node:crypto';
import type { Currency } from '../config/types.ts';
import type { BookingRequestInput } from '../lib/validation.ts';
import {
  BLOCKING_STATUSES,
  BOOKING_STATUSES,
  FOLLOW_UP_STATUSES,
  PAYMENT_STATUSES,
  type BookingStatus,
  type PaymentStatus,
} from './database.ts';
import type { Db, Exec } from './client.ts';

export interface Booking {
  id: number;
  reference: string;
  source: 'website' | 'admin';
  fullName: string;
  email: string | null;
  phone: string;
  country: string | null;
  requestedUnitId: string | null;
  unitId: string | null;
  checkIn: string;
  checkOut: string;
  guests: number;
  message: string | null;
  contactMethod: 'whatsapp' | 'phone' | 'email';
  lang: 'en' | 'am';
  /** 'block' = dates closed by the team (not a guest booking). */
  kind: 'booking' | 'block';
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  quotedAmount: number | null;
  quotedCurrency: Currency | null;
  /** Amount received so far, in the quoted currency. */
  paidAmount: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface Note { id: number; author: string; body: string; createdAt: string }
export interface HistoryEntry { id: number; actor: string; change: string; createdAt: string }

export type BookingErrorCode = 'BOOKING_OVERLAP' | 'UNIT_REQUIRED' | 'UNIT_UNAVAILABLE' | 'NOT_FOUND' | 'INVALID';

export class BookingError extends Error {
  readonly code: BookingErrorCode;
  constructor(code: BookingErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

const SELECT = `SELECT id, reference, source, full_name AS fullName, email, phone, country,
  requested_unit_id AS requestedUnitId, unit_id AS unitId, check_in AS checkIn, check_out AS checkOut,
  guests, message, contact_method AS contactMethod, lang, kind, status, payment_status AS paymentStatus,
  quoted_amount AS quotedAmount, quoted_currency AS quotedCurrency, paid_amount AS paidAmount, created_at AS createdAt, updated_at AS updatedAt
  FROM bookings`;

const BLOCKING_SQL = BLOCKING_STATUSES.map((s) => `'${s}'`).join(', ');
const FOLLOW_UP_SQL = FOLLOW_UP_STATUSES.map((s) => `'${s}'`).join(', ');

const REF_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newReference(): string {
  let s = '';
  for (let i = 0; i < 6; i++) s += REF_ALPHABET[randomInt(REF_ALPHABET.length)];
  return `REQ-${s}`;
}

/** Turn database trigger errors into friendly BookingErrors. */
function translate(err: unknown): never {
  if (err instanceof BookingError) throw err;
  const message = err instanceof Error ? err.message : String(err);
  if (message.includes('BOOKING_OVERLAP')) {
    throw new BookingError('BOOKING_OVERLAP', 'This room already has a confirmed booking that overlaps these dates.');
  }
  if (message.includes('UNIT_REQUIRED')) {
    throw new BookingError('UNIT_REQUIRED', 'Choose a room before confirming this booking.');
  }
  throw err;
}

export type ListFilter = 'follow-up' | 'upcoming' | 'all' | 'closed';

export class BookingStore {
  readonly db: Db;

  constructor(db: Db) {
    this.db = db;
  }

  /** Rooms that have a CONFIRMED (or checked-in) booking overlapping the stay. Pending requests are ignored. */
  async blockedUnitIds(checkIn: string, checkOut: string, excludeBookingId = 0, q: Exec = this.db): Promise<Set<string>> {
    const rows = await q.all<{ unitId: string }>(`SELECT DISTINCT unit_id AS unitId FROM bookings
        WHERE unit_id IS NOT NULL AND status IN (${BLOCKING_SQL}) AND id <> ?
          AND check_in < ? AND ? < check_out`, [excludeBookingId, checkOut, checkIn]);
    return new Set(rows.map((r) => r.unitId));
  }

  /**
   * Store a booking REQUEST from the website (status NEW — never confirmed automatically).
   * Re-sending the same idempotency key returns the original request instead of a duplicate.
   */
  createRequest(input: BookingRequestInput, idempotencyKey: string | null): Promise<{ booking: Booking; duplicate: boolean }> {
    return this.db.transaction(async (tx) => {
      if (idempotencyKey) {
        const existing = await tx.get<Booking>(`${SELECT} WHERE idempotency_key = ?`, [idempotencyKey]);
        if (existing) return { booking: existing, duplicate: true };
      }
      if (input.unitId && (await this.blockedUnitIds(input.checkIn, input.checkOut, 0, tx)).has(input.unitId)) {
        throw new BookingError('UNIT_UNAVAILABLE', 'This room is already booked for some of these dates. Please choose other dates or "No preference".');
      }
      const id = await this.insert(tx, input, { idempotencyKey, source: 'website', status: 'NEW', paymentStatus: 'UNPAID', actor: 'website' });
      return { booking: (await this.get(id, tx))!, duplicate: false };
    });
  }

  /** A booking added by the family (e.g. arranged by phone or WhatsApp). */
  async createManual(input: BookingRequestInput, status: BookingStatus, paymentStatus: PaymentStatus, actor: string): Promise<Booking> {
    try {
      return await this.db.transaction(async (tx) => {
        const id = await this.insert(tx, input, { idempotencyKey: null, source: 'admin', status, paymentStatus, actor });
        return (await this.get(id, tx))!;
      });
    } catch (err) {
      translate(err);
    }
  }

  private async insert(
    tx: Exec,
    input: BookingRequestInput,
    opts: { idempotencyKey: string | null; source: 'website' | 'admin'; status: BookingStatus; paymentStatus: PaymentStatus; actor: string },
  ): Promise<number> {
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const result = await tx.run(`INSERT INTO bookings (reference, idempotency_key, source, full_name, email, phone, country,
            requested_unit_id, unit_id, check_in, check_out, guests, message, contact_method, status, payment_status, lang)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
          newReference(), opts.idempotencyKey, opts.source, input.fullName, input.email, input.phone, input.country,
          input.unitId, input.unitId, input.checkIn, input.checkOut, input.guests, input.message, input.contactMethod,
          opts.status, opts.paymentStatus, input.lang ?? 'en',
        ]);
        const id = Number(result.lastId);
        await this.log(tx, id, opts.actor, opts.source === 'website' ? 'Request received from website' : `Created by host as ${opts.status}`);
        return id;
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.includes('bookings.reference')) continue; // extremely rare reference collision — retry
        throw err;
      }
    }
    throw new Error('Could not generate a unique booking reference.');
  }

  get(id: number, q: Exec = this.db): Promise<Booking | null> {
    return q.get<Booking>(`${SELECT} WHERE id = ?`, [id]);
  }

  list(filter: ListFilter, today: string): Promise<Booking[]> {
    switch (filter) {
      case 'follow-up':
        return this.db.all<Booking>(`${SELECT} WHERE kind = 'booking' AND status IN (${FOLLOW_UP_SQL}) ORDER BY created_at ASC`);
      case 'upcoming':
        return this.db.all<Booking>(`${SELECT} WHERE kind = 'booking' AND status IN ('CONFIRMED', 'CHECKED_IN') AND check_out >= ? ORDER BY check_in ASC`, [today]);
      case 'closed':
        return this.db.all<Booking>(`${SELECT} WHERE kind = 'booking' AND status IN ('COMPLETED', 'REJECTED', 'CANCELLED') ORDER BY check_in DESC`);
      default:
        return this.db.all<Booking>(`${SELECT} WHERE kind = 'booking' ORDER BY created_at DESC`);
    }
  }

  async counts(today: string): Promise<Record<ListFilter, number> & { newRequests: number; unpaidConfirmed: number; arrivingSoon: number }> {
    const r = await this.db.get<Record<string, number>>(`SELECT
      SUM(kind = 'booking' AND status IN (${FOLLOW_UP_SQL})) AS followUp,
      SUM(kind = 'booking' AND status IN ('CONFIRMED', 'CHECKED_IN') AND check_out >= ?) AS upcoming,
      SUM(kind = 'booking' AND status IN ('COMPLETED', 'REJECTED', 'CANCELLED')) AS closed,
      SUM(kind = 'booking') AS total,
      SUM(kind = 'booking' AND status = 'NEW') AS newRequests,
      SUM(kind = 'booking' AND status IN ('CONFIRMED', 'CHECKED_IN') AND payment_status IN ('UNPAID', 'PARTIALLY_PAID')) AS unpaidConfirmed,
      SUM(kind = 'booking' AND status = 'CONFIRMED' AND check_in >= ? AND check_in <= date(?, '+7 days')) AS arrivingSoon
      FROM bookings`, [today, today, today]);
    const n = (k: string) => Number(r?.[k] ?? 0);
    return {
      'follow-up': n('followUp'), upcoming: n('upcoming'), closed: n('closed'), all: n('total'),
      newRequests: n('newRequests'), unpaidConfirmed: n('unpaidConfirmed'), arrivingSoon: n('arrivingSoon'),
    };
  }

  /** Other bookings on the same room with overlapping dates (confirmed ones and open requests). */
  overlapping(booking: Booking): Promise<Booking[]> {
    const unit = booking.unitId ?? booking.requestedUnitId;
    if (!unit) return Promise.resolve([]);
    return this.db.all<Booking>(`${SELECT} WHERE id <> ? AND unit_id = ? AND status NOT IN ('REJECTED', 'CANCELLED')
        AND check_in < ? AND ? < check_out ORDER BY check_in`, [booking.id, unit, booking.checkOut, booking.checkIn]);
  }

  /** Every booking, request and blocked period touching [from, to) — for the calendar. */
  between(from: string, to: string): Promise<Booking[]> {
    return this.db.all<Booking>(`${SELECT} WHERE status NOT IN ('REJECTED', 'CANCELLED') AND check_in < ? AND ? < check_out ORDER BY check_in, id`, [to, from]);
  }

  /** Close a room for some dates (owner use, repairs …). Refused if a confirmed stay overlaps. */
  async createBlock(unitId: string, from: string, to: string, reason: string, actor: string): Promise<Booking> {
    try {
      return await this.db.transaction(async (tx) => {
        for (let attempt = 0; attempt < 5; attempt++) {
          try {
            const result = await tx.run(`INSERT INTO bookings (reference, source, kind, full_name, phone, requested_unit_id, unit_id, check_in, check_out,
                guests, message, contact_method, status, payment_status)
                VALUES (?, 'admin', 'block', ?, '-', ?, ?, ?, ?, 1, NULL, 'phone', 'CONFIRMED', 'UNPAID')`,
              [newReference().replace('REQ-', 'BLK-'), reason.trim().slice(0, 120) || 'Blocked', unitId, unitId, from, to]);
            const id = Number(result.lastId);
            await this.log(tx, id, actor, `Dates blocked: ${from} → ${to}`);
            return (await this.get(id, tx))!;
          } catch (err) {
            const msg = err instanceof Error ? err.message : '';
            if (msg.includes('bookings.reference')) continue;
            throw err;
          }
        }
        throw new Error('Could not generate a unique reference.');
      });
    } catch (err) {
      translate(err);
    }
  }

  notes(bookingId: number): Promise<Note[]> {
    return this.db.all<Note>('SELECT id, author, body, created_at AS createdAt FROM booking_notes WHERE booking_id = ? ORDER BY created_at DESC, id DESC', [bookingId]);
  }

  history(bookingId: number): Promise<HistoryEntry[]> {
    return this.db.all<HistoryEntry>('SELECT id, actor, change, created_at AS createdAt FROM booking_history WHERE booking_id = ? ORDER BY created_at DESC, id DESC', [bookingId]);
  }

  async addNote(bookingId: number, author: string, body: string): Promise<void> {
    const text = body.trim().slice(0, 4000);
    if (!text) throw new BookingError('INVALID', 'The note is empty.');
    if (!(await this.get(bookingId))) throw new BookingError('NOT_FOUND', 'Booking not found.');
    await this.db.run('INSERT INTO booking_notes (booking_id, author, body) VALUES (?, ?, ?)', [bookingId, author, text]);
  }

  async update(
    id: number,
    changes: { status?: BookingStatus; paymentStatus?: PaymentStatus; unitId?: string | null; quotedAmount?: number | null; quotedCurrency?: Currency | null; paidAmount?: number | null; checkIn?: string; checkOut?: string; guests?: number },
    actor: string,
  ): Promise<Booking> {
    try {
      return await this.db.transaction(async (tx) => {
        const current = await this.get(id, tx);
        if (!current) throw new BookingError('NOT_FOUND', 'Booking not found.');
        if (changes.status && !BOOKING_STATUSES.includes(changes.status)) throw new BookingError('INVALID', 'Unknown status.');
        if (changes.paymentStatus && !PAYMENT_STATUSES.includes(changes.paymentStatus)) throw new BookingError('INVALID', 'Unknown payment status.');

        const next = {
          status: changes.status ?? current.status,
          paymentStatus: changes.paymentStatus ?? current.paymentStatus,
          unitId: changes.unitId !== undefined ? changes.unitId : current.unitId,
          quotedAmount: changes.quotedAmount !== undefined ? changes.quotedAmount : current.quotedAmount,
          quotedCurrency: changes.quotedCurrency !== undefined ? changes.quotedCurrency : current.quotedCurrency,
          paidAmount: changes.paidAmount !== undefined ? changes.paidAmount : current.paidAmount,
          checkIn: changes.checkIn ?? current.checkIn,
          checkOut: changes.checkOut ?? current.checkOut,
          guests: changes.guests ?? current.guests,
        };
        if (next.checkOut <= next.checkIn) throw new BookingError('INVALID', 'Check-out must be after check-in.');
        if (!(next.guests >= 1)) throw new BookingError('INVALID', 'There must be at least 1 guest.');
        await tx.run(`UPDATE bookings SET status = ?, payment_status = ?, unit_id = ?, quoted_amount = ?, quoted_currency = ?, paid_amount = ?,
            check_in = ?, check_out = ?, guests = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`,
          [next.status, next.paymentStatus, next.unitId, next.quotedAmount, next.quotedCurrency, next.paidAmount, next.checkIn, next.checkOut, next.guests, id]);
        const log = async (label: string, from: unknown, to: unknown) => {
          if (from !== to) await this.log(tx, id, actor, `${label}: ${from ?? '—'} → ${to ?? '—'}`);
        };
        await log('Status', current.status, next.status);
        await log('Payment', current.paymentStatus, next.paymentStatus);
        await log('Room', current.unitId, next.unitId);
        await log('Check-in', current.checkIn, next.checkIn);
        await log('Check-out', current.checkOut, next.checkOut);
        await log('Guests', current.guests, next.guests);
        await log('Quote', current.quotedAmount === null ? null : `${current.quotedAmount} ${current.quotedCurrency ?? ''}`.trim(),
          next.quotedAmount === null ? null : `${next.quotedAmount} ${next.quotedCurrency ?? ''}`.trim());
        await log('Paid', current.paidAmount, next.paidAmount);
        return (await this.get(id, tx))!;
      });
    } catch (err) {
      translate(err);
    }
  }

  private async log(tx: Exec, bookingId: number, actor: string, change: string): Promise<void> {
    await tx.run('INSERT INTO booking_history (booking_id, actor, change) VALUES (?, ?, ?)', [bookingId, actor, change]);
  }
}
