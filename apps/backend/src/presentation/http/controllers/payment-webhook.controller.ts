import {
  Body, Controller, HttpCode, Post,
} from '@nestjs/common';
import { OK, type OkDto } from '../../../application/common/dto/ok.dto.js';
import { ConfirmPaymentDto } from '../../../application/public-raffle/dto/public-raffle.dto.js';
import { ConfirmOnlinePaymentUseCase } from '../../../application/public-raffle/use-cases/confirm-online-payment.use-case.js';
import { appConfig } from '../../../config/app.config.js';
import { RateLimit } from '../guards/rate-limit.guard.js';
import type { RateLimitRule } from '../interfaces/rate-limit.interface.js';

const WEBHOOK_LIMIT: RateLimitRule = { bucket: 'webhook', limit: appConfig.paymentWebhooksPerMinute, windowMs: 60_000 };

@Controller('webhooks')
export class PaymentWebhookController {
  constructor(private readonly confirmOnlinePayment: ConfirmOnlinePaymentUseCase) {}

  @Post('infinitepay')
  @HttpCode(200)
  @RateLimit(WEBHOOK_LIMIT)
  async infinitepay(@Body() data: ConfirmPaymentDto): Promise<OkDto> {
    await this.confirmOnlinePayment.execute({
      orderNsu: data.order_nsu,
      slug: data.invoice_slug || data.slug,
      transactionNsu: data.transaction_nsu,
    });
    return OK;
  }
}
