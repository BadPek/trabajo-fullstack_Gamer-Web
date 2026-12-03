CREATE UNIQUE INDEX uq_order_idempotency_key
    ON order_idempotency (idempotency_key);
