import { randomBytes } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import {
  appConfig, infinitepayWebhookUrl, publicRaffleUrl, secureCookies,
} from '../../config/app.config.js';
import { PaymentGatewayError } from '../../domain/errors/domain.errors.js';
import type {
  PaymentCheckRequest, PaymentCheckResult, PaymentLink, PaymentLinkRequest,
} from '../../domain/interfaces/payment.interface.js';
import { PaymentGateway } from '../../domain/repositories/payment-gateway.js';
import { isPaymentLinkUsable } from '../../domain/rules/payment.rules.js';
import type { InfinitePayLinkBody, InfinitePayResponse } from './interfaces/infinitepay-api.interface.js';

const NOT_ENABLED = 'external_checkout_not_enabled';
const UNAVAILABLE = 'Não foi possível falar com a InfinitePay agora. Tente de novo em instantes.';
const NOT_ENABLED_MESSAGE = 'A InfinitePay não aceitou essa InfiniteTag. Confira se ela está certa e se o checkout integrado está ativado.';
const LINK_FIELDS = ['url', 'checkout_url', 'link', 'payment_url', 'payment_link'];
const MAX_DESCRIPTION = 100;

const toCents = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : 0);

@Injectable()
export class InfinitePayClient extends PaymentGateway {
  private readonly logger = new Logger('InfinitePay');

  async createLink(request: PaymentLinkRequest): Promise<PaymentLink> {
    const body: InfinitePayLinkBody = {
      handle: request.handle,
      items: [{
        quantity: request.quantity,
        price: request.unitPriceCents,
        description: request.description.slice(0, MAX_DESCRIPTION),
      }],
      order_nsu: request.orderNsu,
      redirect_url: publicRaffleUrl(request.raffleSlug),
    };
    if (secureCookies) body.webhook_url = infinitepayWebhookUrl;
    return this.requestLink(body);
  }

  async checkPayment(request: PaymentCheckRequest): Promise<PaymentCheckResult> {
    const res = await this.post('/payment_check', {
      handle: request.handle,
      order_nsu: request.orderNsu,
      transaction_nsu: request.transactionNsu,
      slug: request.slug,
    });
    if (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429) {
      return { paid: false, amountCents: 0, paidAmountCents: 0, captureMethod: null };
    }
    if (res.status !== 200 || !res.body) throw this.unavailable(`payment_check respondeu ${res.status}`);
    const b = res.body;
    const captureMethod = typeof b.capture_method === 'string' ? b.capture_method.slice(0, 32) : null;
    return {
      paid: b.success === true && b.paid === true,
      amountCents: toCents(b.amount),
      paidAmountCents: toCents(b.paid_amount),
      captureMethod,
    };
  }

  async verifyHandle(handle: string): Promise<void> {
    await this.requestLink({
      handle,
      items: [{ quantity: 1, price: 100, description: 'Teste de conexão do Minha Rifa (não pague)' }],
      order_nsu: `minharifa-teste-${randomBytes(6).toString('hex')}`,
      redirect_url: appConfig.appUrl,
    });
  }

  private async requestLink(body: InfinitePayLinkBody): Promise<PaymentLink> {
    const res = await this.post('/links', body);
    if (res.body?.error === NOT_ENABLED) throw new PaymentGatewayError('not_enabled', NOT_ENABLED_MESSAGE);
    if (res.status < 200 || res.status >= 300 || !res.body) {
      throw this.unavailable(`links respondeu ${res.status} (${String(res.body?.error ?? 'sem código')})`);
    }
    const url = this.findLink(res.body);
    if (!url) throw this.unavailable(`links sem URL válida (campos: ${Object.keys(res.body).join(', ')})`);
    return { url };
  }

  private findLink(body: Record<string, unknown>): string | null {
    const sources = [body, body.data].filter((v): v is Record<string, unknown> => v != null && typeof v === 'object');
    for (const source of sources) {
      for (const field of LINK_FIELDS) {
        const value = source[field];
        if (typeof value === 'string' && isPaymentLinkUsable(value)) return value;
      }
    }
    return null;
  }

  private async post(path: string, payload: unknown): Promise<InfinitePayResponse> {
    let res: Response;
    try {
      res = await fetch(`${appConfig.infinitepayApiUrl}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
        redirect: 'error',
        signal: AbortSignal.timeout(appConfig.infinitepayTimeoutMs),
      });
    } catch (err) {
      throw this.unavailable(`falha de rede em ${path}: ${(err as Error).name}`);
    }
    const text = await res.text().catch(() => '');
    let body: Record<string, unknown> | null = null;
    try {
      const parsed: unknown = JSON.parse(text);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>;
    } catch {
      body = null;
    }
    return { status: res.status, body };
  }

  private unavailable(detail: string): PaymentGatewayError {
    this.logger.warn(detail);
    return new PaymentGatewayError('unavailable', UNAVAILABLE);
  }
}
