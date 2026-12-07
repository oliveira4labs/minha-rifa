export interface PaymentLinkRequest {
  handle: string;
  orderNsu: string;
  description: string;
  quantity: number;
  unitPriceCents: number;
  raffleSlug: string;
}

export interface PaymentLink {
  url: string;
}

export interface PaymentCheckRequest {
  handle: string;
  orderNsu: string;
  transactionNsu: string;
  slug: string;
}

export interface PaymentCheckResult {
  paid: boolean;
  amountCents: number;
  paidAmountCents: number;
  captureMethod: string | null;
}

export type PaymentGatewayFailure = 'not_enabled' | 'unavailable';
