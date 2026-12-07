import type { PaymentOutcome } from '../../../domain/interfaces/order.interface.js';
import { MAX_NUMBERS } from '../../../domain/rules/raffle.rules.js';
import {
  IntInRange, OptionalText, Phone, RequiredText,
} from '../../common/validation.js';

export class HoldNumberDto {
  @OptionalText('Carrinho', 64) token!: string;
  @IntInRange('Número', 1, MAX_NUMBERS) number!: number;
}

export class ReleaseNumberDto {
  @RequiredText('Carrinho', 64) token!: string;
  @IntInRange('Número', 1, MAX_NUMBERS) number!: number;
}

export class ReserveNumbersDto {
  @RequiredText('Carrinho', 64) token!: string;
  @RequiredText('Nome', 80) name!: string;
  @Phone('WhatsApp') phone!: string;
}

export interface HoldNumberInput {
  slug: string;
  data: HoldNumberDto;
}

export interface ReleaseNumberInput {
  slug: string;
  data: ReleaseNumberDto;
}

export interface ReserveNumbersInput {
  slug: string;
  data: ReserveNumbersDto;
}

export interface GetPublicRaffleInput {
  slug: string;
  viewerId: number | null;
}

export interface PublicRaffleInfoDto {
  slug: string;
  title: string;
  description: string;
  total_numbers: number;
  price_cents: number;
  pix_key: string;
  whatsapp: string;
  reserve_minutes: number;
  max_per_buyer: number | null;
  draw_date: number | null;
  status: string;
  visibility: string;
  payment_method: string;
}

export interface PublicRaffleDto {
  raffle: PublicRaffleInfoDto;
  photos: string[];
  taken: [number, 'p' | 'r'][];
  winner: { number: number } | null;
}

export interface CartDto {
  token: string | null;
  numbers: number[];
  expires_at: number | null;
}

export interface ReservationDto {
  token: string;
}

export interface BuyerOrderDto {
  token: string;
  status: string;
  buyer_name: string | null;
  numbers: number[];
  total_cents: number;
  expires_at: number;
  proof_sent_at: number | null;
  paid_online: boolean;
  refund_needed: boolean;
}

export interface PaymentLinkDto {
  url: string;
}

export class ConfirmPaymentDto {
  @OptionalText('Pedido', 64) order_nsu!: string;
  @OptionalText('Fatura', 128) slug!: string;
  @OptionalText('Fatura', 128) invoice_slug!: string;
  @OptionalText('Transação', 128) transaction_nsu!: string;
}

export interface ConfirmPaymentInput {
  orderNsu: string;
  slug: string;
  transactionNsu: string;
}

export interface PaymentConfirmationDto {
  status: PaymentOutcome;
}
