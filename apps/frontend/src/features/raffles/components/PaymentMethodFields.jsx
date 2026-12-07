import { ExternalLink } from '../../../shared/ui/components';
import { INFINITEPAY_CHECKOUT_SETTINGS_URL, normalizeInfiniteTag } from '../model/raffleFormModel';

const METHODS = [
  {
    value: 'whatsapp',
    title: 'PIX + WhatsApp',
    text: 'O comprador faz o PIX para a sua chave e avisa no WhatsApp. Você confere e confirma.',
  },
  {
    value: 'infinitepay',
    title: 'InfinitePay',
    text: 'O comprador paga com Pix ou cartão e a confirmação é automática.',
  },
];

function InfinitePayTutorial() {
  return (
    <details className="tutorial">
      <summary>Como pegar sua InfiniteTag e ativar o pagamento</summary>
      <ol>
        <li>Crie sua conta na InfinitePay pelo app (é grátis).</li>
        <li>
          Ache a sua <b>InfiniteTag</b>: é o seu nome de usuário na InfinitePay, que começa com <b>$</b> (ex.: <b>$minhaloja</b>).
          Ela aparece no app, no seu perfil.
        </li>
        <li>
          Ative o pagamento por link: no app ou na{' '}
          <ExternalLink href={INFINITEPAY_CHECKOUT_SETTINGS_URL}>Conta Web</ExternalLink>, abra <b>Configurações do Checkout</b> e
          ligue <b>Habilitar checkout integrado</b>.
        </li>
        <li>Cole a InfiniteTag aqui, sem o $. Quando você salvar, a gente confere com a InfinitePay.</li>
      </ol>
      <p className="small muted">
        O dinheiro cai direto na sua conta InfinitePay. Pix sem taxa; cartão com a taxa do seu plano na InfinitePay.
      </p>
    </details>
  );
}

export function PaymentMethodFields({ values, field, onMethodChange, whatsappInput }) {
  const online = values.payment_method === 'infinitepay';
  const tag = normalizeInfiniteTag(values.infinitepay_handle);

  return (
    <fieldset className="payment-method stack-sm">
      <legend>Como você quer receber?</legend>
      <div className="choice-list" role="radiogroup">
        {METHODS.map((m) => (
          <label key={m.value} className={`choice${values.payment_method === m.value ? ' on' : ''}`}>
            <input
              type="radio"
              name="payment_method"
              value={m.value}
              checked={values.payment_method === m.value}
              onChange={() => onMethodChange(m.value)}
            />
            <span>
              <b>{m.title}</b>
              <span className="hint">{m.text}</span>
            </span>
          </label>
        ))}
      </div>

      {online ? (
        <div className="stack-sm">
          <label>Sua InfiniteTag <span className="hint">Sem o $. Os pagamentos vão direto para essa conta</span>
            <span className="tag-input">
              <span aria-hidden="true">$</span>
              <input
                {...field('infinitepay_handle')}
                maxLength={40}
                required
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="minhaloja"
              />
            </span>
          </label>
          {tag && (
            <p className="small notice">
              Os pagamentos vão para <b>${tag}</b>. Confira com atenção: se a tag estiver errada, o dinheiro vai para outra pessoa.
            </p>
          )}
          <InfinitePayTutorial />
          <label>Seu WhatsApp (com DDD) <span className="hint">Para os compradores falarem com você</span>
            {whatsappInput}
          </label>
        </div>
      ) : (
        <div className="grid2">
          <label>Chave PIX para pagamento <span className="hint">Para onde os compradores enviam o PIX</span>
            <input {...field('pix_key')} maxLength={200} required placeholder="CPF, celular, e-mail ou chave aleatória" />
          </label>
          <label>Seu WhatsApp (com DDD) <span className="hint">Para onde os compradores avisam que fizeram o PIX</span>
            {whatsappInput}
          </label>
        </div>
      )}
    </fieldset>
  );
}
