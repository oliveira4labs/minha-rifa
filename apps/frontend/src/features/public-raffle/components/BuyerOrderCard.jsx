import { useCopy } from '../../../shared/hooks/useCopy';
import { formatDate, formatMoney, padNumbers } from '../../../shared/lib/format';
import { whatsappLink } from '../../../shared/lib/whatsapp';
import { CopyBox, Countdown, ExternalLink, Tag } from '../../../shared/ui/components';

function receiptMessage(raffle, order, numbersText) {
  const label = order.numbers.length > 1 ? 'Números' : 'Número';
  return [
    `Olá! Aqui é ${order.buyer_name} 👋`,
    `Quero reservar na rifa *${raffle.title}*:`,
    '',
    `🎟️ ${label}: *${numbersText}*`,
    `💰 Total: *${formatMoney(order.total_cents)}*`,
    '',
    'Já fiz o PIX, pode conferir? 🙏',
  ].join('\n');
}

const numbersLabel = (numbers) => (numbers.length === 1
  ? `número ${numbers[0]}`
  : `números ${numbers.slice(0, -1).join(', ')} e ${numbers.at(-1)}`);

const capitalize = (text) => text[0].toUpperCase() + text.slice(1);

const shortDate = (ms) => formatDate(ms).replace(/\/\d{4}, /, ' às ');

function OrderRow({ variant, icon, title, subtitle }) {
  return (
    <div className={`order-row ${variant}`}>
      <span className="order-icon" aria-hidden="true">{icon}</span>
      <div className="grow">
        <b>{title}</b>
        <div className="small muted">{subtitle}</div>
      </div>
    </div>
  );
}

function PendingOrder({ order, numbers, raffle, onProofSent }) {
  const copy = useCopy();
  return (
    <div className="order pending">
      <div className="order-head">
        <span className="order-icon" aria-hidden="true">💸</span>
        <b className="grow">Falta o PIX</b>
        <Tag variant="pending">Finalize em <Countdown to={order.expires_at} /></Tag>
      </div>
      <div className="stack-sm">
        <span>
          Faça o PIX de <b className="num">{formatMoney(order.total_cents)}</b> ({numbersLabel(numbers)}) para a chave:
        </span>
        <CopyBox value={raffle.pix_key}>
          <button type="button" className="btn sm" onClick={() => copy(raffle.pix_key, 'Chave PIX copiada!')}>Copiar</button>
        </CopyBox>
      </div>
      <ExternalLink
        className="btn wa"
        href={whatsappLink(raffle.whatsapp, receiptMessage(raffle, order, numbers.join(', ')))}
        onClick={() => onProofSent(order.token)}
      >
        Já paguei, avisar o organizador
      </ExternalLink>
    </div>
  );
}

function OnlinePendingOrder({ order, numbers, paying, onPay }) {
  return (
    <div className="order pending">
      <div className="order-head">
        <span className="order-icon" aria-hidden="true">💳</span>
        <b className="grow">Falta pagar</b>
        <Tag variant="pending">Finalize em <Countdown to={order.expires_at} /></Tag>
      </div>
      <span>
        Pague <b className="num">{formatMoney(order.total_cents)}</b> ({numbersLabel(numbers)}) com Pix ou cartão.
        A confirmação é automática.
      </span>
      <button type="button" className="btn primary" disabled={paying} onClick={() => onPay(order.token)}>
        {paying ? 'Abrindo o pagamento…' : 'Pagar agora'}
      </button>
      <p className="small muted">Você vai para a página segura da InfinitePay e volta para cá depois de pagar.</p>
    </div>
  );
}

const sortedNumbers = (orders) => orders.flatMap((o) => o.numbers).sort((a, b) => a - b);

export function BuyerOrders({ orders, raffle, onProofSent, payingToken, onPay }) {
  const paid = orders.filter((o) => o.status === 'paid');
  const waiting = orders.filter((o) => o.status === 'proof_sent');
  const pending = orders.filter((o) => o.status === 'pending');
  const refunds = orders.filter((o) => o.refund_needed);
  const online = raffle.payment_method === 'infinitepay';
  const label = (list) => capitalize(numbersLabel(padNumbers(sortedNumbers(list), raffle.total_numbers)));
  return (
    <>
      {pending.map((o) => (online ? (
        <OnlinePendingOrder
          key={o.token}
          order={o}
          numbers={padNumbers(o.numbers, raffle.total_numbers)}
          paying={payingToken === o.token}
          onPay={onPay}
        />
      ) : (
        <PendingOrder
          key={o.token}
          order={o}
          numbers={padNumbers(o.numbers, raffle.total_numbers)}
          raffle={raffle}
          onProofSent={onProofSent}
        />
      )))}
      {refunds.map((o) => (
        <OrderRow
          key={o.token}
          variant="waiting"
          icon="↩️"
          title="Pagamento fora do prazo"
          subtitle={`Os números foram liberados antes do pagamento chegar. O organizador vai devolver ${formatMoney(o.total_cents)}.`}
        />
      ))}
      {waiting.length > 0 && (
        <OrderRow
          variant="waiting"
          icon="⏳"
          title="Aguardando confirmação"
          subtitle={`${label(waiting)} · avisado em ${shortDate(Math.max(...waiting.map((o) => o.proof_sent_at)))}`}
        />
      )}
      {paid.length > 0 && (
        <OrderRow variant="paid" icon="🍀" title="Pagamento confirmado" subtitle={`${label(paid)} · boa sorte!`} />
      )}
    </>
  );
}
