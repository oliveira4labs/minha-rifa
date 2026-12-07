import type { Order } from '../interfaces/order.interface.js';
import type { PaymentMethod, Raffle } from '../interfaces/raffle.interface.js';
import { BusinessRuleError } from '../errors/domain.errors.js';

export const PAYMENT_METHODS: readonly PaymentMethod[] = ['whatsapp', 'infinitepay'];

export const MIN_ONLINE_PRICE_CENTS = 100;

const INFINITE_TAG = /^[a-z0-9][a-z0-9._-]{1,39}$/;
const ORDER_NSU_PREFIX = 'minharifa-';
const ORDER_NSU = /^minharifa-(\d{1,15})$/;
const GATEWAY_REFERENCE = /^[A-Za-z0-9._:-]{1,128}$/;

export const normalizeInfiniteTag = (value: string): string => value.trim().replace(/^\$+/, '').toLowerCase();

export function assertInfiniteTag(value: string): string {
  const tag = normalizeInfiniteTag(value);
  if (!tag) throw new BusinessRuleError('Preencha a sua InfiniteTag.');
  if (!INFINITE_TAG.test(tag)) {
    throw new BusinessRuleError('InfiniteTag inválida. Use só a tag, sem o $ (ex.: minhaloja).');
  }
  return tag;
}

export function assertOnlinePrice(priceCents: number): void {
  if (priceCents < MIN_ONLINE_PRICE_CENTS) {
    throw new BusinessRuleError('Para receber pela InfinitePay, cada número precisa custar pelo menos R$ 1,00.');
  }
}

export const toOrderNsu = (orderId: number): string => `${ORDER_NSU_PREFIX}${orderId}`;

export function parseOrderNsu(value: string): number | null {
  const match = ORDER_NSU.exec(value);
  if (!match) return null;
  const id = Number(match[1]);
  return Number.isSafeInteger(id) ? id : null;
}

export const isGatewayReference = (value: string): boolean => GATEWAY_REFERENCE.test(value);

export const paysOnline = (raffle: Raffle): boolean =>
  raffle.paymentMethod === 'infinitepay' && raffle.infinitepayHandle != null;

export const orderTotalCents = (order: Order, raffle: Raffle): number =>
  order.paymentAmountCents ?? order.numbers.length * raffle.priceCents;

export const isPaymentLinkUsable = (url: string): boolean => {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && (parsed.hostname === 'infinitepay.io' || parsed.hostname.endsWith('.infinitepay.io'));
  } catch {
    return false;
  }
};
