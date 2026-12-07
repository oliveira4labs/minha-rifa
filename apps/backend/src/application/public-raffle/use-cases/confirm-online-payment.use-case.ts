import { Inject, Injectable } from '@nestjs/common';
import type { ConfirmedPayment, Order, PaymentOutcome } from '../../../domain/interfaces/order.interface.js';
import { NumbersUnavailableError } from '../../../domain/errors/domain.errors.js';
import {
  isGatewayReference, orderTotalCents, parseOrderNsu, toOrderNsu,
} from '../../../domain/rules/payment.rules.js';
import type { UseCase } from '../../common/interfaces/use-case.interface.js';
import type { ConfirmPaymentInput, PaymentConfirmationDto } from '../dto/public-raffle.dto.js';
import { OrderRepository } from '../../../domain/repositories/order.repository.js';
import type { IOrderRepository } from '../../../domain/repositories/interfaces/order.repository.interface.js';
import { PaymentGateway } from '../../../domain/repositories/payment-gateway.js';
import type { IPaymentGateway } from '../../../domain/repositories/interfaces/payment-gateway.interface.js';
import { RaffleRepository } from '../../../domain/repositories/raffle.repository.js';
import type { IRaffleRepository } from '../../../domain/repositories/interfaces/raffle.repository.interface.js';
import { UnitOfWork } from '../../../domain/repositories/unit-of-work.js';
import type { IUnitOfWork } from '../../../domain/repositories/interfaces/unit-of-work.interface.js';

const result = (status: PaymentOutcome): PaymentConfirmationDto => ({ status });

@Injectable()
export class ConfirmOnlinePaymentUseCase implements UseCase<ConfirmPaymentInput, PaymentConfirmationDto> {
  constructor(
    @Inject(OrderRepository) private readonly orders: IOrderRepository,
    @Inject(RaffleRepository) private readonly raffles: IRaffleRepository,
    @Inject(PaymentGateway) private readonly payments: IPaymentGateway,
    @Inject(UnitOfWork) private readonly unitOfWork: IUnitOfWork,
  ) {}

  async execute({ orderNsu, slug, transactionNsu }: ConfirmPaymentInput): Promise<PaymentConfirmationDto> {
    const orderId = parseOrderNsu(orderNsu);
    if (orderId == null || !isGatewayReference(slug) || !isGatewayReference(transactionNsu)) return result('ignored');

    const order = await this.orders.findById(orderId);
    const raffle = order && await this.raffles.findById(order.raffleId);
    if (!order || !raffle || !order.paymentHandle) return result('ignored');
    if (order.paymentTransactionNsu === transactionNsu) return result(this.knownOutcome(order));

    const check = await this.payments.checkPayment({
      handle: order.paymentHandle,
      orderNsu: toOrderNsu(order.id),
      transactionNsu,
      slug,
    });
    if (!check.paid || check.amountCents < orderTotalCents(order, raffle)) return result('not_paid');

    const payment: ConfirmedPayment = { transactionNsu, captureMethod: check.captureMethod, paidAt: Date.now() };
    return result(await this.unitOfWork.run(() => this.settle(order.id, payment)));
  }

  private async settle(orderId: number, payment: ConfirmedPayment): Promise<PaymentOutcome> {
    const order = await this.orders.findById(orderId);
    const raffle = order && await this.raffles.findById(order.raffleId);
    if (!order || !raffle) return 'ignored';
    if (order.paymentTransactionNsu === payment.transactionNsu) return this.knownOutcome(order);

    if ((order.status === 'pending' || order.status === 'proof_sent') && await this.orders.markPaidOnline(order.id, payment)) {
      return 'paid';
    }

    if (order.status === 'paid' && await this.orders.attachPayment(order.id, payment)) return 'already_paid';

    const released = order.status === 'expired' || order.status === 'cancelled';
    if (released && raffle.status === 'open' && order.refundNeededAt == null) {
      try {
        if (await this.orders.restorePaid(order, payment)) return 'paid';
      } catch (err) {
        if (!(err instanceof NumbersUnavailableError)) throw err;
      }
    }

    await this.orders.flagRefund(order.id, payment);
    return 'refund_needed';
  }

  private knownOutcome(order: Order): PaymentOutcome {
    return order.refundNeededAt != null && order.status !== 'paid' ? 'refund_needed' : 'already_paid';
  }
}
