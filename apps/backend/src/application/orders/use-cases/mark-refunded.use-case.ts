import { Inject, Injectable } from '@nestjs/common';
import { BusinessRuleError, NotFoundError } from '../../../domain/errors/domain.errors.js';
import type { UseCase } from '../../common/interfaces/use-case.interface.js';
import { OK, type OkDto } from '../../common/dto/ok.dto.js';
import type { OwnedOrderRefDto } from '../dto/order.dto.js';
import { OrderRepository } from '../../../domain/repositories/order.repository.js';
import type { IOrderRepository } from '../../../domain/repositories/interfaces/order.repository.interface.js';
import { RaffleRepository } from '../../../domain/repositories/raffle.repository.js';
import type { IRaffleRepository } from '../../../domain/repositories/interfaces/raffle.repository.interface.js';

@Injectable()
export class MarkRefundedUseCase implements UseCase<OwnedOrderRefDto, OkDto> {
  constructor(
    @Inject(OrderRepository) private readonly orders: IOrderRepository,
    @Inject(RaffleRepository) private readonly raffles: IRaffleRepository,
  ) {}

  async execute({ userId, orderId }: OwnedOrderRefDto): Promise<OkDto> {
    const order = await this.orders.findById(orderId);
    const raffle = order && await this.raffles.findByIdAndOwner(order.raffleId, userId);
    if (!order || !raffle) throw new NotFoundError('Pedido não encontrado.');
    if (!await this.orders.markRefunded(order.id, Date.now())) {
      throw new BusinessRuleError('Esta devolução já foi marcada. Atualize a página.');
    }
    return OK;
  }
}
