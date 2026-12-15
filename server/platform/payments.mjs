import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { DatabaseUnavailableError, getDatabase } from './db.mjs';
import { redactDatabaseUrlFromMessage } from './auth.mjs';
import { findSessionUser } from './session.mjs';
import { isSameOrigin } from '../tutor/http.mjs';

// Premium obuna: Click va Payme orqali to'lov. Ikkala provayder ham "pay by link" usulida ishlaydi —
// frontend to'g'ridan-to'g'ri Click/Payme checkout havolasiga yo'naltiradi (src/utils/payments.js),
// alohida "invoice yaratish" so'rovi kerak emas. Bu yerda faqat ularning webhook'lari ishlanadi.
//
// Ma'lum cheklov: agar Payme to'langan tranzaksiyani CancelTransaction bilan bekor qilsa, bu kod uni
// 'cancelled' deb belgilaydi, lekin premium_until avtomatik orqaga qaytarilmaydi (qo'lda tekshirish kerak).

function json(status, payload, headers = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      ...headers,
    },
  });
}

export function premiumPriceSom() {
  const value = Number.parseInt(process.env.PAYMENTS_PREMIUM_PRICE_SOM, 10);
  return Number.isFinite(value) && value > 0 ? value : 29000;
}

function premiumDays() {
  const value = Number.parseInt(process.env.PAYMENTS_PREMIUM_DAYS, 10);
  return Number.isFinite(value) && value > 0 ? value : 30;
}

// Tranzaksiyani 'paid' qiladi va premiumni uzaytiradi — bitta SQL buyrug'ida, faqat status hali 'pending'
// bo'lsa. Bir vaqtda kelgan ikkita webhook (retry) premiumni ikki marta uzaytira olmaydi: ikkinchisi hech
// qanday qatorni o'zgartirmaydi va null qaytaradi.
async function markPaidAndExtendPremium(sql, transactionId) {
  const [row] = await sql`
    WITH paid AS (
      UPDATE payment_transactions
      SET status = 'paid', paid_at = now()
      WHERE id = ${transactionId} AND status = 'pending'
      RETURNING *
    ), extended AS (
      UPDATE app_users u
      SET premium_until = GREATEST(COALESCE(u.premium_until, now()), now()) + (${premiumDays()} * interval '1 day')
      FROM paid
      WHERE u.id = paid.user_id
      RETURNING u.id
    )
    SELECT paid.* FROM paid
  `;
  return row || null;
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a ?? ''));
  const right = Buffer.from(String(b ?? ''));
  return left.length === right.length && timingSafeEqual(left, right);
}

/* ----------------------------- Click ----------------------------- */
// Hujjat: https://docs.click.uz/en/click-api-request-for-partners/ — Prepare (action=0) / Complete (action=1).
const CLICK_ERROR = {
  OK: 0,
  SIGN_FAILED: -1,
  AMOUNT_MISMATCH: -2,
  ACTION_NOT_FOUND: -3,
  ALREADY_PAID: -4,
  USER_NOT_FOUND: -5,
  TRANSACTION_NOT_FOUND: -6,
  REQUEST_ERROR: -8,
  TRANSACTION_CANCELLED: -9,
};

function clickSignatureValid(params, secretKey) {
  const base = params.merchant_prepare_id
    ? `${params.click_trans_id}${params.service_id}${secretKey}${params.merchant_trans_id}${params.merchant_prepare_id}${params.amount}${params.action}${params.sign_time}`
    : `${params.click_trans_id}${params.service_id}${secretKey}${params.merchant_trans_id}${params.amount}${params.action}${params.sign_time}`;
  return safeEqual(createHash('md5').update(base).digest('hex'), params.sign_string);
}

async function handleClick(request, sql) {
  const secretKey = process.env.CLICK_SECRET_KEY?.trim();
  if (!secretKey) return json(503, { error: CLICK_ERROR.REQUEST_ERROR, error_note: 'To‘lov tizimi sozlanmagan' });

  const form = await request.formData().catch(() => null);
  if (!form) return json(400, { error: CLICK_ERROR.REQUEST_ERROR, error_note: 'So‘rovni o‘qib bo‘lmadi' });
  const params = Object.fromEntries(form.entries());
  const reply = (error, error_note, extra = {}) => json(200, {
    click_trans_id: params.click_trans_id, merchant_trans_id: params.merchant_trans_id, error, error_note, ...extra,
  });

  if (!clickSignatureValid(params, secretKey)) return reply(CLICK_ERROR.SIGN_FAILED, 'Imzo noto‘g‘ri');

  const userId = String(params.merchant_trans_id || '');
  const [user] = await sql`SELECT id FROM app_users WHERE id = ${userId}`;
  if (!user) return reply(CLICK_ERROR.USER_NOT_FOUND, 'Foydalanuvchi topilmadi');

  const amountTiyin = Math.round(Number.parseFloat(params.amount) * 100);
  if (!Number.isFinite(amountTiyin) || amountTiyin !== premiumPriceSom() * 100) return reply(CLICK_ERROR.AMOUNT_MISMATCH, 'Summa mos emas');

  const action = String(params.action);

  if (action === '0') {
    const [existing] = await sql`SELECT id, status FROM payment_transactions WHERE provider = 'click' AND external_id = ${params.click_trans_id}`;
    if (existing?.status === 'paid') return reply(CLICK_ERROR.ALREADY_PAID, 'Allaqachon to‘langan');
    if (existing?.status === 'cancelled') return reply(CLICK_ERROR.TRANSACTION_CANCELLED, 'Tranzaksiya bekor qilingan');
    const id = existing?.id || randomUUID();
    if (!existing) {
      await sql`
        INSERT INTO payment_transactions (id, provider, external_id, user_id, amount_tiyin, status)
        VALUES (${id}, 'click', ${params.click_trans_id}, ${userId}, ${amountTiyin}, 'pending')
      `;
    }
    return reply(CLICK_ERROR.OK, 'OK', { merchant_prepare_id: id });
  }

  if (action === '1') {
    const [transaction] = await sql`
      SELECT id, status FROM payment_transactions
      WHERE id = ${String(params.merchant_prepare_id || '')} AND provider = 'click' AND external_id = ${params.click_trans_id}
    `;
    if (!transaction) return reply(CLICK_ERROR.TRANSACTION_NOT_FOUND, 'Tranzaksiya topilmadi');
    if (transaction.status === 'paid') return reply(CLICK_ERROR.ALREADY_PAID, 'Allaqachon to‘langan', { merchant_confirm_id: transaction.id });
    if (transaction.status === 'cancelled') return reply(CLICK_ERROR.TRANSACTION_CANCELLED, 'Tranzaksiya bekor qilingan');
    if (Number(params.error) < 0) {
      await sql`UPDATE payment_transactions SET status = 'cancelled', cancelled_at = now() WHERE id = ${transaction.id} AND status = 'pending'`;
      return reply(CLICK_ERROR.TRANSACTION_CANCELLED, 'Click tomonidan bekor qilindi');
    }
    const paid = await markPaidAndExtendPremium(sql, transaction.id);
    if (!paid) {
      // Parallel so'rov uni allaqachon yopgan: haqiqiy holatni qaytaramiz.
      const [current] = await sql`SELECT status FROM payment_transactions WHERE id = ${transaction.id}`;
      if (current?.status === 'paid') return reply(CLICK_ERROR.ALREADY_PAID, 'Allaqachon to‘langan', { merchant_confirm_id: transaction.id });
      return reply(CLICK_ERROR.TRANSACTION_CANCELLED, 'Tranzaksiya bekor qilingan');
    }
    return reply(CLICK_ERROR.OK, 'OK', { merchant_confirm_id: transaction.id });
  }

  return reply(CLICK_ERROR.ACTION_NOT_FOUND, 'Noma’lum amal');
}

/* ----------------------------- Payme ----------------------------- */
// Hujjat: https://developer.help.paycom.uz/protokol-merchant-api/ — JSON-RPC 2.0, Basic auth (Paycom:KEY).
const PAYME_ERROR = {
  PARSE_ERROR: -32700,
  METHOD_NOT_FOUND: -32601,
  AUTH_FAILED: -32504,
  INVALID_AMOUNT: -31001,
  TRANSACTION_NOT_FOUND: -31003,
  CANNOT_PERFORM: -31008,
  ACCOUNT_NOT_FOUND: -31050,
};
const PAYME_TIMEOUT_MS = 12 * 60 * 60 * 1000; // Payme: 12 soatdan keyin to'lanmagan tranzaksiya avtomatik bekor bo'ladi.
const PAYME_STATE = { CREATED: 1, COMPLETED: 2, CANCELLED: -1, CANCELLED_AFTER_COMPLETE: -2 };

function paymeAuthValid(request) {
  const key = process.env.PAYME_KEY?.trim();
  if (!key) return false;
  const header = request.headers.get('authorization') || '';
  const expected = `Basic ${Buffer.from(`Paycom:${key}`).toString('base64')}`;
  return safeEqual(header, expected);
}

function paymeTime(value) {
  return value ? new Date(value).getTime() : null;
}

function paymeTransactionView(row) {
  return {
    create_time: paymeTime(row.created_at),
    perform_time: row.status === 'paid' ? paymeTime(row.paid_at) : 0,
    cancel_time: row.status === 'cancelled' ? paymeTime(row.cancelled_at) : 0,
    transaction: row.id,
    state: row.status === 'paid' ? PAYME_STATE.COMPLETED : row.status === 'cancelled' ? (row.paid_at ? PAYME_STATE.CANCELLED_AFTER_COMPLETE : PAYME_STATE.CANCELLED) : PAYME_STATE.CREATED,
  };
}

async function paymeCheckAccount(sql, account, amountTiyin) {
  if (!Number.isInteger(amountTiyin) || amountTiyin !== premiumPriceSom() * 100) {
    return { code: PAYME_ERROR.INVALID_AMOUNT, message: { uz: 'Summa noto‘g‘ri', ru: 'Неверная сумма', en: 'Incorrect amount' } };
  }
  const userId = String(account?.user_id || '');
  const [user] = userId ? await sql`SELECT id FROM app_users WHERE id = ${userId}` : [];
  if (!user) return { code: PAYME_ERROR.ACCOUNT_NOT_FOUND, message: { uz: 'Foydalanuvchi topilmadi', ru: 'Пользователь не найден', en: 'User not found' }, data: 'user_id' };
  return null;
}

async function paymeMethod(sql, method, params) {
  if (method === 'CheckPerformTransaction') {
    const error = await paymeCheckAccount(sql, params.account, params.amount);
    if (error) return { error };
    return { result: { allow: true } };
  }

  if (method === 'CreateTransaction') {
    const [existing] = await sql`SELECT * FROM payment_transactions WHERE provider = 'payme' AND external_id = ${params.id}`;
    if (existing) {
      if (existing.status !== 'pending') return { result: paymeTransactionView(existing) };
      if (Date.now() - new Date(existing.created_at).getTime() > PAYME_TIMEOUT_MS) {
        await sql`UPDATE payment_transactions SET status = 'cancelled', cancelled_at = now() WHERE id = ${existing.id}`;
        return { error: { code: PAYME_ERROR.CANNOT_PERFORM, message: { uz: 'Vaqt tugadi', ru: 'Время истекло', en: 'Transaction expired' } } };
      }
      return { result: paymeTransactionView(existing) };
    }
    const error = await paymeCheckAccount(sql, params.account, params.amount);
    if (error) return { error };
    const id = randomUUID();
    const [row] = await sql`
      INSERT INTO payment_transactions (id, provider, external_id, user_id, amount_tiyin, status, created_at)
      VALUES (${id}, 'payme', ${params.id}, ${String(params.account.user_id)}, ${params.amount}, 'pending', ${new Date(params.time).toISOString()})
      RETURNING *
    `;
    return { result: paymeTransactionView(row) };
  }

  if (method === 'PerformTransaction') {
    const [transaction] = await sql`SELECT * FROM payment_transactions WHERE provider = 'payme' AND external_id = ${params.id}`;
    if (!transaction) return { error: { code: PAYME_ERROR.TRANSACTION_NOT_FOUND, message: { uz: 'Tranzaksiya topilmadi', ru: 'Транзакция не найдена', en: 'Transaction not found' } } };
    if (transaction.status === 'paid') return { result: paymeTransactionView(transaction) };
    if (transaction.status === 'cancelled') return { error: { code: PAYME_ERROR.CANNOT_PERFORM, message: { uz: 'Tranzaksiya bekor qilingan', ru: 'Транзакция отменена', en: 'Transaction was cancelled' } } };
    if (Date.now() - new Date(transaction.created_at).getTime() > PAYME_TIMEOUT_MS) {
      await sql`UPDATE payment_transactions SET status = 'cancelled', cancelled_at = now() WHERE id = ${transaction.id} AND status = 'pending'`;
      return { error: { code: PAYME_ERROR.CANNOT_PERFORM, message: { uz: 'Vaqt tugadi', ru: 'Время истекло', en: 'Transaction expired' } } };
    }
    const paid = await markPaidAndExtendPremium(sql, transaction.id);
    if (paid) return { result: paymeTransactionView(paid) };
    // Parallel so'rov uni allaqachon yopgan: haqiqiy holatni qaytaramiz.
    const [current] = await sql`SELECT * FROM payment_transactions WHERE id = ${transaction.id}`;
    if (current?.status === 'paid') return { result: paymeTransactionView(current) };
    return { error: { code: PAYME_ERROR.CANNOT_PERFORM, message: { uz: 'Tranzaksiya bekor qilingan', ru: 'Транзакция отменена', en: 'Transaction was cancelled' } } };
  }

  if (method === 'CancelTransaction') {
    const [transaction] = await sql`SELECT * FROM payment_transactions WHERE provider = 'payme' AND external_id = ${params.id}`;
    if (!transaction) return { error: { code: PAYME_ERROR.TRANSACTION_NOT_FOUND, message: { uz: 'Tranzaksiya topilmadi', ru: 'Транзакция не найдена', en: 'Transaction not found' } } };
    if (transaction.status === 'cancelled') return { result: paymeTransactionView(transaction) };
    const [cancelled] = await sql`UPDATE payment_transactions SET status = 'cancelled', cancelled_at = now() WHERE id = ${transaction.id} RETURNING *`;
    return { result: paymeTransactionView(cancelled) };
  }

  if (method === 'CheckTransaction') {
    const [transaction] = await sql`SELECT * FROM payment_transactions WHERE provider = 'payme' AND external_id = ${params.id}`;
    if (!transaction) return { error: { code: PAYME_ERROR.TRANSACTION_NOT_FOUND, message: { uz: 'Tranzaksiya topilmadi', ru: 'Транзакция не найдена', en: 'Transaction not found' } } };
    return { result: paymeTransactionView(transaction) };
  }

  return { error: { code: PAYME_ERROR.METHOD_NOT_FOUND, message: { uz: 'Noma’lum metod', ru: 'Неизвестный метод', en: 'Method not found' } } };
}

async function handlePayme(request, sql) {
  if (!process.env.PAYME_KEY?.trim()) return json(503, { error: { code: PAYME_ERROR.CANNOT_PERFORM, message: 'To‘lov tizimi sozlanmagan' } });

  let body;
  try {
    body = await request.json();
  } catch {
    return json(200, { error: { code: PAYME_ERROR.PARSE_ERROR, message: 'Parse error' }, id: null });
  }

  if (!paymeAuthValid(request)) {
    return json(200, { error: { code: PAYME_ERROR.AUTH_FAILED, message: { uz: 'Ruxsat yo‘q', ru: 'Недостаточно прав', en: 'Insufficient privilege' } }, id: body?.id ?? null });
  }

  const { method, params, id } = body || {};
  const outcome = await paymeMethod(sql, method, params || {});
  return json(200, { ...outcome, id: id ?? null });
}

/* ------------------------------ Demo ------------------------------ */
// Taqdimot uchun soxta to'lov: Click/Payme shartnomasi tuzilguncha to'lov jarayonini ko'rsatadi, pul olinmaydi.
// Faqat ikkala haqiqiy provayder kaliti ham yo'q bo'lsa ishlaydi (kalit qo'shilishi bilan o'zi o'chadi) yoki
// PAYMENTS_DEMO_MODE=false bilan o'chiriladi. Har bir akkaunt demo'ni faqat bir marta ishlata oladi —
// (provider, external_id) UNIQUE cheklovi buni bazada kafolatlaydi.
const DEMO_PREMIUM_DAYS = 7;

export function paymentsDemoEnabled() {
  if (String(process.env.PAYMENTS_DEMO_MODE || '').trim().toLowerCase() === 'false') return false;
  return !process.env.CLICK_SECRET_KEY?.trim() && !process.env.PAYME_KEY?.trim();
}

async function handleDemo(request, sql) {
  if (request.method === 'GET') return json(200, { enabled: paymentsDemoEnabled(), days: DEMO_PREMIUM_DAYS });
  if (!paymentsDemoEnabled()) return json(403, { error: 'demo_disabled' });
  if (!isSameOrigin(request)) return json(403, { error: 'origin_not_allowed' });
  const user = await findSessionUser(sql, request);
  if (!user) return json(401, { error: 'unauthenticated' });

  const [row] = await sql`
    WITH used AS (
      INSERT INTO payment_transactions (id, provider, external_id, user_id, amount_tiyin, status, paid_at)
      VALUES (${randomUUID()}, 'demo', ${`demo:${user.id}`}, ${user.id}, ${premiumPriceSom() * 100}, 'paid', now())
      ON CONFLICT (provider, external_id) DO NOTHING
      RETURNING user_id
    )
    UPDATE app_users u
    SET premium_until = GREATEST(COALESCE(u.premium_until, now()), now()) + (${DEMO_PREMIUM_DAYS} * interval '1 day')
    FROM used
    WHERE u.id = used.user_id
    RETURNING u.premium_until
  `;
  if (!row) return json(409, { error: 'demo_already_used' });
  return json(200, { premiumUntil: new Date(row.premium_until).toISOString() });
}

/* --------------------------- Entry point --------------------------- */
export async function handlePaymentsRequest(request) {
  try {
    const path = new URL(request.url).pathname;
    if (path === '/api/payments/demo' && request.method === 'GET') return await handleDemo(request, null);
    if (request.method !== 'POST') return json(405, { error: 'method_not_allowed' });
    const sql = getDatabase();
    if (path === '/api/payments/demo') return await handleDemo(request, sql);
    if (path === '/api/payments/click') return await handleClick(request, sql);
    if (path === '/api/payments/payme') return await handlePayme(request, sql);
    return json(404, { error: 'not_found' });
  } catch (error) {
    if (error instanceof DatabaseUnavailableError) return json(503, { error: 'backend_not_configured' });
    console.error('[payments] Request failed:', redactDatabaseUrlFromMessage(error?.message || error));
    return json(500, { error: 'internal_error' });
  }
}
