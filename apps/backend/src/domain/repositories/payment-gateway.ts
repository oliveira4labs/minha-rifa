import type {
  PaymentCheckRequest, PaymentCheckResult, PaymentLink, PaymentLinkRequest,
} from '../interfaces/payment.interface.js';
import type { IPaymentGateway } from './interfaces/payment-gateway.interface.js';

export abstract class PaymentGateway implements IPaymentGateway {
  abstract createLink(request: PaymentLinkRequest): Promise<PaymentLink>;
  abstract checkPayment(request: PaymentCheckRequest): Promise<PaymentCheckResult>;
  abstract verifyHandle(handle: string): Promise<void>;
}
