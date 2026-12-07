import { http } from '../../../shared/api/httpClient';

export const publicRaffleApi = {
  get: (slug) => http.get(`/api/r/${slug}`),
  hold: (slug, { token, number }) => http.post(`/api/r/${slug}/hold`, { token: token ?? '', number }),
  release: (slug, { token, number }) => http.post(`/api/r/${slug}/release`, { token, number }),
  reserve: (slug, { token, name, phone }) => http.post(`/api/r/${slug}/reserve`, { token, name, phone }),
  getOrder: (token) => http.get(`/api/pedido/${token}`),
  pay: (token) => http.post(`/api/pedido/${token}/pagamento`),
  confirmPayment: ({ order_nsu, slug, transaction_nsu }) =>
    http.post('/api/pagamentos/infinitepay/confirmar', { order_nsu, slug, transaction_nsu }),
  proofSent: (token) => http.post(`/api/pedido/${token}/comprovante`, undefined, { keepalive: true }),
};
