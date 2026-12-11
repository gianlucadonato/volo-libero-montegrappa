-- One payment row per Stripe Checkout Session: fulfilment runs from both the
-- webhook and the success page, and Stripe retries webhooks, so the second
-- attempt must collide here instead of recording the payment again.
-- Checked before adding it: no duplicates in production.
CREATE UNIQUE INDEX "payment_stripe_checkout_session_id_key" ON "payment"("stripe_checkout_session_id");
