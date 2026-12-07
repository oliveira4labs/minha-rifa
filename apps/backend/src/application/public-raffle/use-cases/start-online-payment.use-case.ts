import { Inject, Injectable } from '@nestjs/common';
import { BusinessRuleError, NotFoundError } from '../../../domain/errors/domain.errors.js';
import { isAwaitingBuyer } from '../../../domain/rules/order.rules.js';
import { isPaymentLinkUsable, paysOnline, toOrderNsu } from '../../../domain/rules/payment.rules.js';
import { assertOpen } from '../../../domain/rules/raffle.rules.js';
import type { UseCase } from '../../common/interfaces/use-case.interface.js';
import type { PaymentLinkDto } from '../dto/public-raffle.dto.js';
import { OrderRepository } from '../../../domain/repositories/order.repository.js';
import type { IOrderRepository } from '../../../domain/repositories/interfaces/order.repository.interface.js';
import { PaymentGateway } from '../../../domain/repositories/payment-gateway.js';
import type { IPaymentGateway } from '../../../domain/repositories/interfaces/payment-gateway.interface.js';
import { RaffleRepository } from '../../../domain/repositories/raffle.repository.js';
import type { IRaffleRepository } from '../../../domain/repositories/interfaces/raffle.repository.interface.js';

const EXPIRED = 'O prazo desta reserva acabou e os números foram liberados.';

@Injectable()
export class StartOnlinePaymentUseCase implements UseCase<string, PaymentLinkDto> {
  constructor(
    @Inject(OrderRepository) private readonly orders: IOrderRepository,
    @Inject(RaffleRepository) private readonly raffles: IRaffleRepository,
    @Inject(PaymentGateway) private readonly payments: IPaymentGateway,
  ) {}

  async execute(token: string): Promise<PaymentLinkDto> {
    const order = await this.orders.findByToken(token);
    const raffle = order && await this.raffles.findById(order.raffleId);
    if (!order || !raffle) throw new NotFoundError('Pedido não encontrado.');
    assertOpen(raffle, 'Esta rifa já foi encerrada.');
    if (order.status === 'paid') throw new BusinessRuleError('Este pedido já está pago.');
    if (order.status === 'held') throw new BusinessRuleError('Confirme seu nome e WhatsApp antes de pagar.');
    if (order.status !== 'pending' || !isAwaitingBuyer(order)) throw new BusinessRuleError(EXPIRED);

    if (order.paymentUrl && isPaymentLinkUsable(order.paymentUrl)) return { url: order.paymentUrl };
    if (!paysOnline(raffle)) throw new BusinessRuleError('Esta rifa não recebe pagamento online. Use a chave PIX.');

    const handle = raffle.infinitepayHandle!;
    const link = await this.payments.createLink({
      handle,
      orderNsu: toOrderNsu(order.id),
      description: `Rifa ${raffle.title}`,
      quantity: order.numbers.length,
      unitPriceCents: raffle.priceCents,
      raffleSlug: raffle.slug,
    });

    const saved = await this.orders.savePaymentLink(order.id, {
      url: link.url,
      handle,
      amountCents: order.numbers.length * raffle.priceCents,
    });
    if (saved) return { url: link.url };

    const current = await this.orders.findById(order.id);
    if (current?.paymentUrl && isPaymentLinkUsable(current.paymentUrl)) return { url: current.paymentUrl };
    throw new BusinessRuleError(EXPIRED);
  }
}
