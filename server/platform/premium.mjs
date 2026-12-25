import { randomUUID } from 'node:crypto';
import { DatabaseUnavailableError, getDatabase } from './db.mjs';
import { redactDatabaseUrlFromMessage } from './auth.mjs';
import { findSessionUser } from './session.mjs';
import { isSameOrigin } from '../tutor/http.mjs';
import { PLANS, planOffers, planPriceSom, premiumDays, premiumPriceSom } from './payments.mjs';
import { ensureUserColumns } from './userColumns.mjs';
import { notifyAdminsNewReceipt, notifyReceiptReviewed } from '../telegram/notify.mjs';

// Pro obuna karta orqali (Click/Payme shartnomasi tuzilguncha): o'quvchi admin ko'rsatgan kartaga pul
// o'tkazadi va chek skrinshotini yuboradi, admin tekshirib tasdiqlaydi — shunda premium uzaytiriladi.
// Chek rasmi bazada base64 ko'rinishida saqlanadi (brauzer uni ~1280px JPEG ga siqib yuboradi).

const RECEIPT_MAX_BYTES = 1_200_000;
const BODY_MAX_CHARS = 1_700_000;
const RECEIPT_TYPES = {
  'image/jpeg': (bytes) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
  'image/png': (bytes) => bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47,
  'image/webp': (bytes) => bytes.subarray(0, 4).toString('ascii') === 'RIFF' && bytes.subarray(8, 12).toString('ascii') === 'WEBP',
};
const ROUTES = {
  '/api/premium': ['GET'],
  '/api/premium/request': ['POST'],
  '/api/admin/premium/requests': ['GET', 'PATCH'],
  '/api/admin/premium/receipt': ['GET'],
  '/api/admin/premium/cards': ['GET', 'POST', 'PATCH', 'DELETE'],
};

export class HttpError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

function json(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff' },
  });
}

async function readJson(request, maxChars = 16_384) {
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) throw new HttpError(415, 'json_required');
  if (Number(request.headers.get('content-length') || 0) > maxChars) throw new HttpError(413, 'request_too_large');
  const text = await request.text();
  if (text.length > maxChars) throw new HttpError(413, 'request_too_large');
  try {
    const body = JSON.parse(text);
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('not an object');
    return body;
  } catch {
    throw new HttpError(400, 'invalid_json');
  }
}

function requireSameOrigin(request) {
  if (!isSameOrigin(request)) throw new HttpError(403, 'origin_not_allowed');
}

const isUuid = (value) => /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(String(value || ''));

function cardView(row, { admin = false } = {}) {
  const view = { id: row.id, cardNumber: row.card_number, holderName: row.holder_name, bank: row.bank };
  return admin ? { ...view, isActive: row.is_active, createdAt: row.created_at } : view;
}

function requestView(row) {
  if (!row) return null;
  return {
    id: row.id,
    status: row.status,
    plan: row.plan || 'standard',
    amountSom: Number(row.amount_som),
    cardSnapshot: row.card_snapshot,
    adminNote: row.admin_note || '',
    createdAt: row.created_at,
    reviewedAt: row.reviewed_at,
  };
}

/* ------------------------------ O'quvchi ------------------------------ */
// Narx, faol kartalar va o'quvchining oxirgi so'rovi — sayt (/api/premium) va Telegram bot uchun umumiy.
export async function getPremiumOffer(sql, user) {
  const cards = await sql`
    SELECT id, card_number, holder_name, bank FROM payment_cards
    WHERE is_active ORDER BY created_at
  `;
  const [latest] = await sql`
    SELECT id, status, to_jsonb(premium_requests)->>'plan' AS plan, amount_som, card_snapshot, admin_note, created_at, reviewed_at
    FROM premium_requests WHERE user_id = ${user.id}
    ORDER BY created_at DESC LIMIT 1
  `;
  return {
    priceSom: premiumPriceSom(),
    plans: planOffers(),
    days: premiumDays(),
    cards: cards.map((card) => cardView(card)),
    request: requestView(latest),
    premiumUntil: user.premium_until ? new Date(user.premium_until).toISOString() : null,
    proUntil: user.pro_until ? new Date(user.pro_until).toISOString() : null,
  };
}

async function getPremiumInfo(sql, user) {
  return json(200, await getPremiumOffer(sql, user));
}

// Chek rasmi: hajmi va haqiqiy turi (fayl boshidagi baytlar) tekshiriladi.
export function validateReceipt(mime, bytes) {
  if (!RECEIPT_TYPES[mime]) throw new HttpError(400, 'invalid_receipt');
  if (bytes.length < 1024 || bytes.length > RECEIPT_MAX_BYTES) throw new HttpError(400, 'invalid_receipt_size');
  if (!RECEIPT_TYPES[mime](bytes)) throw new HttpError(400, 'invalid_receipt');
  return { mime, bytes };
}

export const RECEIPT_LIMIT_BYTES = RECEIPT_MAX_BYTES;

function decodeReceipt(value) {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(String(value || ''));
  if (!match) throw new HttpError(400, 'invalid_receipt');
  const [, mime, base64] = match;
  return validateReceipt(mime, Buffer.from(base64, 'base64'));
}

async function createRequest(request, sql, user) {
  requireSameOrigin(request);
  const body = await readJson(request, BODY_MAX_CHARS);
  if (!isUuid(body.cardId)) throw new HttpError(400, 'invalid_card');
  const receipt = decodeReceipt(body.receipt);
  const row = await submitPremiumRequest(sql, user, { cardId: body.cardId, plan: body.plan, ...receipt });
  return json(201, { request: requestView(row) });
}

// Sayt va bot uchun umumiy: bitta kutilayotgan so'rov, kuniga 3 ta, chek hajmi/turi. Adminlarga Telegramda xabar boradi.
export async function submitPremiumRequest(sql, user, { cardId, plan = 'standard', mime, bytes }) {
  if (!PLANS.includes(plan)) throw new HttpError(400, 'invalid_plan');
  if (!isUuid(cardId)) throw new HttpError(400, 'invalid_card');
  const receipt = { ...validateReceipt(mime, bytes), base64: bytes.toString('base64') };
  const [card] = await sql`SELECT id, card_number, holder_name, bank FROM payment_cards WHERE id = ${cardId} AND is_active`;
  if (!card) throw new HttpError(400, 'invalid_card');

  const [recent] = await sql`
    SELECT count(*)::int AS count FROM premium_requests
    WHERE user_id = ${user.id} AND created_at >= now() - interval '24 hours'
  `;
  if (recent.count >= 3) throw new HttpError(429, 'too_many_requests');

  await ensureUserColumns(sql);
  // Bir vaqtda faqat bitta kutilayotgan so'rov: premium_requests_one_pending unique index buni kafolatlaydi.
  const snapshot = [card.bank, card.card_number, card.holder_name].filter(Boolean).join(' · ');
  const [row] = await sql`
    INSERT INTO premium_requests (id, user_id, card_id, card_snapshot, plan, amount_som, receipt_mime, receipt_base64)
    VALUES (${randomUUID()}, ${user.id}, ${card.id}, ${snapshot}, ${plan}, ${planPriceSom(plan)}, ${receipt.mime}, ${receipt.base64})
    ON CONFLICT DO NOTHING
    RETURNING id, status, plan, amount_som, card_snapshot, admin_note, created_at, reviewed_at
  `;
  if (!row) throw new HttpError(409, 'request_pending');
  // Telegram xabari xato bersa ham so'rov saqlangan qoladi.
  await notifyAdminsNewReceipt(sql, { ...row, user, bytes: receipt.bytes }).catch(() => {});
  return row;
}

/* -------------------------------- Admin -------------------------------- */
async function listRequests(request, sql) {
  const status = new URL(request.url).searchParams.get('status') || 'pending';
  if (!['pending', 'approved', 'rejected', 'all'].includes(status)) throw new HttpError(400, 'invalid_status');
  const rows = await sql`
    SELECT r.id, r.status, to_jsonb(r)->>'plan' AS plan, r.amount_som, r.card_snapshot, r.admin_note, r.created_at, r.reviewed_at,
           u.id AS user_id, u.email, u.display_name, u.premium_until
    FROM premium_requests r
    JOIN app_users u ON u.id = r.user_id
    WHERE ${status} = 'all' OR r.status = ${status}
    ORDER BY (r.status = 'pending') DESC, r.created_at DESC
    LIMIT 100
  `;
  return json(200, {
    requests: rows.map((row) => ({
      ...requestView(row),
      user: { id: row.user_id, email: row.email, displayName: row.display_name, premiumUntil: row.premium_until },
    })),
  });
}

async function getReceipt(request, sql) {
  const id = new URL(request.url).searchParams.get('id');
  if (!isUuid(id)) throw new HttpError(400, 'invalid_request_id');
  const [row] = await sql`SELECT receipt_mime, receipt_base64 FROM premium_requests WHERE id = ${id}`;
  if (!row) throw new HttpError(404, 'request_not_found');
  return new Response(Buffer.from(row.receipt_base64, 'base64'), {
    status: 200,
    headers: {
      'Cache-Control': 'private, no-store',
      'Content-Type': row.receipt_mime,
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

async function reviewRequest(request, sql, admin) {
  requireSameOrigin(request);
  const body = await readJson(request);
  const { request: row, premiumUntil } = await reviewPremiumRequest(sql, admin, body);
  return json(200, premiumUntil === undefined ? { request: requestView(row) } : { request: requestView(row), premiumUntil });
}

// Sayt (admin panel) va Telegram bot uchun umumiy. Faqat 'pending' so'rov o'zgaradi: ikki marta bosilsa
// ikkinchisi 409 oladi va obuna bir marta uzayadi. Natija o'quvchiga Telegramda ham yuboriladi.
export async function reviewPremiumRequest(sql, admin, input) {
  const id = String(input?.id || '');
  const action = String(input?.action || '');
  const note = String(input?.note || '').trim().slice(0, 300);
  if (!isUuid(id) || !['approve', 'reject'].includes(action)) throw new HttpError(400, 'invalid_review');
  if (action === 'reject' && !note) throw new HttpError(400, 'reject_reason_required');

  if (action === 'reject') {
    const [row] = await sql`
      UPDATE premium_requests
      SET status = 'rejected', admin_note = ${note}, reviewed_by = ${admin.id}, reviewed_at = now()
      WHERE id = ${id} AND status = 'pending'
      RETURNING id, user_id, status, amount_som, card_snapshot, admin_note, created_at, reviewed_at
    `;
    if (!row) throw new HttpError(409, 'request_not_pending');
    await notifyReceiptReviewed(sql, row).catch(() => {});
    return { request: row };
  }

  await ensureUserColumns(sql);
  // Tasdiqlash bitta SQL buyrug'ida: so'rov holati, to'lov yozuvi va premium muddati birga o'zgaradi,
  // ikki marta bosilsa ham premium faqat bir marta uzaytiriladi (status = 'pending' sharti).
  const [row] = await sql`
    WITH reviewed AS (
      UPDATE premium_requests
      SET status = 'approved', admin_note = ${note}, reviewed_by = ${admin.id}, reviewed_at = now()
      WHERE id = ${id} AND status = 'pending'
      RETURNING id, user_id, status, plan, amount_som, card_snapshot, admin_note, created_at, reviewed_at
    ), recorded AS (
      INSERT INTO payment_transactions (id, provider, external_id, user_id, amount_tiyin, status, paid_at)
      SELECT ${randomUUID()}, 'manual', reviewed.id, reviewed.user_id, reviewed.amount_som * 100, 'paid', now()
      FROM reviewed
      RETURNING id
    ), extended AS (
      UPDATE app_users u
      SET premium_until = GREATEST(COALESCE(u.premium_until, now()), now()) + (${premiumDays()} * interval '1 day'),
          pro_until = CASE WHEN reviewed.plan = 'pro'
            THEN GREATEST(COALESCE(u.pro_until, now()), now()) + (${premiumDays()} * interval '1 day')
            ELSE u.pro_until END
      FROM reviewed
      WHERE u.id = reviewed.user_id
      RETURNING u.premium_until
    )
    SELECT reviewed.*, (SELECT premium_until FROM extended) AS premium_until FROM reviewed
  `;
  if (!row) throw new HttpError(409, 'request_not_pending');
  await notifyReceiptReviewed(sql, row).catch(() => {});
  return { request: row, premiumUntil: row.premium_until };
}

function parseCardInput(body) {
  const digits = String(body.cardNumber || '').replace(/\D/g, '');
  const holderName = String(body.holderName || '').trim().replace(/\s+/g, ' ');
  const bank = String(body.bank || '').trim().replace(/\s+/g, ' ');
  if (digits.length !== 16) throw new HttpError(400, 'invalid_card_number');
  if (holderName.length < 3 || holderName.length > 80) throw new HttpError(400, 'invalid_holder_name');
  if (bank.length > 60) throw new HttpError(400, 'invalid_bank');
  return {
    cardNumber: digits.replace(/(\d{4})(?=\d)/g, '$1 '),
    holderName,
    bank,
    isActive: body.isActive === undefined ? true : Boolean(body.isActive),
  };
}

async function manageCards(request, sql) {
  const method = request.method.toUpperCase();
  if (method === 'GET') {
    const cards = await sql`SELECT id, card_number, holder_name, bank, is_active, created_at FROM payment_cards ORDER BY created_at`;
    return json(200, { cards: cards.map((card) => cardView(card, { admin: true })) });
  }
  requireSameOrigin(request);
  if (method === 'DELETE') {
    const id = new URL(request.url).searchParams.get('id');
    if (!isUuid(id)) throw new HttpError(400, 'invalid_card');
    const [row] = await sql`DELETE FROM payment_cards WHERE id = ${id} RETURNING id`;
    return row ? json(200, { ok: true }) : json(404, { error: 'card_not_found' });
  }
  const body = await readJson(request);
  const card = parseCardInput(body);
  if (method === 'POST') {
    const [row] = await sql`
      INSERT INTO payment_cards (id, card_number, holder_name, bank, is_active)
      VALUES (${randomUUID()}, ${card.cardNumber}, ${card.holderName}, ${card.bank}, ${card.isActive})
      RETURNING id, card_number, holder_name, bank, is_active, created_at
    `;
    return json(201, { card: cardView(row, { admin: true }) });
  }
  if (!isUuid(body.id)) throw new HttpError(400, 'invalid_card');
  const [row] = await sql`
    UPDATE payment_cards
    SET card_number = ${card.cardNumber}, holder_name = ${card.holderName}, bank = ${card.bank},
        is_active = ${card.isActive}, updated_at = now()
    WHERE id = ${body.id}
    RETURNING id, card_number, holder_name, bank, is_active, created_at
  `;
  return row ? json(200, { card: cardView(row, { admin: true }) }) : json(404, { error: 'card_not_found' });
}

/* ------------------------------ Entry point ------------------------------ */
async function handle(request) {
  const path = new URL(request.url).pathname;
  const method = request.method.toUpperCase();
  const allowed = ROUTES[path];
  if (!allowed) return json(404, { error: 'not_found' });
  if (!allowed.includes(method)) return json(405, { error: 'method_not_allowed' });

  const sql = getDatabase();
  const user = await findSessionUser(sql, request);
  if (!user) return json(401, { error: 'unauthenticated' });

  if (path === '/api/premium') return getPremiumInfo(sql, user);
  if (path === '/api/premium/request') return createRequest(request, sql, user);

  if (user.role !== 'admin') return json(403, { error: 'forbidden' });
  if (path === '/api/admin/premium/requests') return method === 'GET' ? listRequests(request, sql) : reviewRequest(request, sql, user);
  if (path === '/api/admin/premium/receipt') return getReceipt(request, sql);
  return manageCards(request, sql);
}

export async function handlePremiumRequest(request) {
  try {
    return await handle(request);
  } catch (error) {
    if (error instanceof HttpError) return json(error.status, { error: error.code });
    if (error instanceof DatabaseUnavailableError) return json(503, { error: 'backend_not_configured' });
    console.error('[premium] Request failed:', redactDatabaseUrlFromMessage(error?.message || error));
    return json(500, { error: 'internal_error' });
  }
}
