-- Taqdimot uchun demo to'lov (pul olinmaydi): provider ro'yxatiga 'demo' qo'shiladi.
-- Faqat CHECK cheklovini kengaytiradi, mavjud qatorlar o'zgarmaydi.
ALTER TABLE payment_transactions DROP CONSTRAINT IF EXISTS payment_transactions_provider_check;

ALTER TABLE payment_transactions
  ADD CONSTRAINT payment_transactions_provider_check
  CHECK (provider IN ('click', 'payme', 'demo'));
