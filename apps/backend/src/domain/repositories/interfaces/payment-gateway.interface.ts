import type {
  PaymentCheckRequest, PaymentCheckResult, PaymentLink, PaymentLinkRequest,
} from '../../interfaces/payment.interface.js';

export interface IPaymentGateway {
  createLink(request: PaymentLinkRequest): Promise<PaymentLink>;
  checkPayment(request: PaymentCheckRequest): Promise<PaymentCheckResult>;
  verifyHandle(handle: string): Promise<void>;
}
