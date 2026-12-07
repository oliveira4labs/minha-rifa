import type { Migration } from '../interfaces/migration.interface.js';

const migration: Migration = {
  up: `
    ALTER TABLE raffles
      ADD COLUMN payment_method TEXT NOT NULL DEFAULT 'whatsapp' CHECK (payment_method IN ('whatsapp', 'infinitepay')),
      ADD COLUMN infinitepay_handle TEXT;
    ALTER TABLE raffles
      ADD CONSTRAINT raffles_infinitepay_handle_check
      CHECK (payment_method <> 'infinitepay' OR infinitepay_handle IS NOT NULL);

    ALTER TABLE orders
      ADD COLUMN payment_url TEXT,
      ADD COLUMN payment_handle TEXT,
      ADD COLUMN payment_amount_cents BIGINT,
      ADD COLUMN payment_transaction_nsu TEXT,
      ADD COLUMN payment_capture_method TEXT,
      ADD COLUMN refund_needed_at BIGINT,
      ADD COLUMN refunded_at BIGINT;
    CREATE UNIQUE INDEX idx_orders_payment_transaction ON orders (payment_transaction_nsu)
      WHERE payment_transaction_nsu IS NOT NULL;
    CREATE INDEX idx_orders_refund_needed ON orders (raffle_id) WHERE refund_needed_at IS NOT NULL;
  `,
  down: `
    DROP INDEX idx_orders_refund_needed;
    DROP INDEX idx_orders_payment_transaction;
    ALTER TABLE orders
      DROP COLUMN refunded_at,
      DROP COLUMN refund_needed_at,
      DROP COLUMN payment_capture_method,
      DROP COLUMN payment_transaction_nsu,
      DROP COLUMN payment_amount_cents,
      DROP COLUMN payment_handle,
      DROP COLUMN payment_url;
    ALTER TABLE raffles DROP CONSTRAINT raffles_infinitepay_handle_check;
    ALTER TABLE raffles
      DROP COLUMN infinitepay_handle,
      DROP COLUMN payment_method;
  `,
};

export default migration;
