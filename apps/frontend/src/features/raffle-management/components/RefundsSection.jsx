import { formatDate, formatMoney, formatPhone, padNumbers } from '../../../shared/lib/format';
import { whatsappLink } from '../../../shared/lib/whatsapp';
import { Chips, ExternalLink } from '../../../shared/ui/components';

const METHOD_LABEL = { pix: 'Pix', credit_card: 'cartão' };

export function RefundsSection({ refunds, raffle, onRefunded }) {
  const open = refunds.filter((r) => r.refunded_at == null);
  if (!open.length) return null;

  return (
    <section className="card stack-sm refunds">
      <h2>Pagamentos para devolver</h2>
      <p className="small muted">
        Estes pagamentos chegaram pela InfinitePay depois que a reserva acabou (ou em dobro), e os números não puderam ser
        garantidos. Devolva o valor pelo app da InfinitePay e marque aqui.
      </p>
      <ul className="order-list">
        {open.map((r) => (
          <li key={r.id} className="admin-order">
            <div className="admin-order-main">
              <div className="admin-order-who">
                <b>{r.buyer_name}</b>
                {r.buyer_phone && (
                  <ExternalLink className="small" href={whatsappLink(r.buyer_phone)}>{formatPhone(r.buyer_phone)}</ExternalLink>
                )}
              </div>
              <b className="num">{formatMoney(r.amount_cents)}</b>
            </div>
            <Chips items={padNumbers(r.numbers, raffle.total_numbers)} />
            <div className="admin-order-foot">
              <span className="small muted">
                Pago {METHOD_LABEL[r.payment_capture_method] ? `no ${METHOD_LABEL[r.payment_capture_method]} ` : ''}em {formatDate(r.refund_needed_at)}
              </span>
              <span className="admin-order-actions">
                <button type="button" className="btn sm" onClick={() => onRefunded(r)}>Já devolvi</button>
              </span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
