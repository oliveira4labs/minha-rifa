# Frontend — Minha Rifa

Interface web do sistema de rifas: React 19 + Vite 8 + React Router 7, em JavaScript (JSX), sem biblioteca de UI.
O visual vem de um único CSS global ([src/shared/styles/global.css](src/shared/styles/global.css)).

- [Como rodar](#como-rodar)
- [Regras de negócio](#regras-de-negócio)
- [Arquitetura](#arquitetura)
- [Convenções](#convenções)

---

## Como rodar

Na raiz do repositório (o front é um workspace npm, `@minha-rifa/frontend`):

| Comando | O que faz |
|---|---|
| `npm install` | Instala as dependências de todos os workspaces |
| `npm run dev` | Postgres no Docker + backend (porta 3000, com `--watch`) + Vite (porta 5173, com recarga automática) |
| `npm run build` | Gera `apps/frontend/dist` |
| `npm start` | Backend servindo o `dist` em http://localhost:3000 |

Em desenvolvimento, o Vite repassa `/api` e `/uploads` para o backend ([vite.config.js](vite.config.js)).
Para apontar para outro backend: `BACKEND_URL=http://host:porta npm run dev -w @minha-rifa/frontend`.

---

## Regras de negócio

### Perfis

| Perfil | Precisa de conta? | O que faz |
|---|---|---|
| **Administrador** | Sim (conta Google) | Cria rifas, divulga o link, confirma pagamentos, sorteia |
| **Comprador** | Não | Abre o link, escolhe números, reserva com nome + WhatsApp, paga via PIX |

Qualquer pessoa pode criar uma conta e vira administradora **apenas das rifas que criar**.

### Conta

- Login **só com Google** (botão "Entrar com Google" em `/`). Não existe mais cadastro por e-mail e senha.
- A tela de entrada (`/`) é um card simples e centralizado: "Entre na sua conta", uma frase sobre o painel, o botão do Google, o link da Política de Privacidade e, abaixo do card, o aviso de que quem compra não precisa de conta.
- Primeiro acesso cria a conta com o nome e o e-mail do Google. Uma conta antiga com o mesmo e-mail é ligada ao Google automaticamente.
- Criar conta nova pode ser desligado sem deploy pela chave `createUser` do remote config (`disabled`): aí só quem já tem conta entra.
- Erros do login voltam para `/?erro=mensagem` e aparecem como toast.
- Ao entrar, a pessoa vai para `/painel`. A sessão dura **24h a partir do login, sem renovação** (cookie `sid`); depois disso, entra de novo pelo Google.
- Quem já está logado e abre `/` é levado direto ao painel; quem não está logado e abre `/painel` ou `/gerenciar` volta para `/`.

### Rifa

| Campo | Regra |
|---|---|
| Título | Obrigatório, até **60** caracteres. Contador "25/60 caracteres" abaixo do campo. Rifas antigas com título maior continuam editáveis enquanto o título não for mexido (dá para adiar a data, trocar fotos etc.); se mudar o título, ele precisa caber em 60 |
| Descrição | Opcional, até **500** caracteres (o estado do prêmio ou o motivo da rifa, em poucas linhas). Contador abaixo do campo. Na página pública aparece cortada em **5 linhas** com "Ver mais"/"Ver menos" quando passa disso |
| Fotos | Até **8**; a primeira é a capa. JPG/PNG/WebP. O navegador reduz para no máx. 1600px no lado maior (JPEG 85%, sem cortar) antes de enviar e recusa originais acima de 30 MB; o servidor aceita até 5 MB por foto. Na página pública a foto aparece inteira, com o fundo desfocado da própria foto preenchendo as sobras |
| Quantidade de números | Entre **2 e 5000**. Números vão de 1 até a quantidade |
| Valor por número | Maior que zero, até R$ 100.000,00. Digitado em reais (`10,00`, `1.234,50`) e enviado em centavos |
| Forma de pagamento | **PIX + WhatsApp** (padrão, o fluxo manual) ou **InfinitePay** (Pix ou cartão, confirmação automática). Rifas antigas ficam em PIX + WhatsApp |
| Chave PIX | Só em PIX + WhatsApp: obrigatória, até 200 caracteres. Texto livre (CPF, celular, e-mail, aleatória) |
| InfiniteTag | Só em InfinitePay: obrigatória, sem o `$` (o `$` e maiúsculas são removidos). Ao salvar, o servidor testa com a InfinitePay se a tag existe e se o checkout integrado está ligado. O formulário mostra "Os pagamentos vão para $tag" e um tutorial de como pegar a tag e ligar o checkout. Cada número precisa custar pelo menos **R$ 1,00** (mínimo da InfinitePay) |
| WhatsApp do administrador | Obrigatório, com DDD (10 a 13 dígitos). Em PIX + WhatsApp é para onde o comprador avisa que pagou; em InfinitePay, só contato |
| Tempo de reserva | Em minutos, horas ou dias. O servidor aceita de **5 minutos a 30 dias**. Padrão em rifa nova: 30 minutos. O campo sempre abre em minutos, também ao editar (uma rifa de 2 horas aparece como 120 minutos). É o prazo do **comprador** (do clique até avisar o organizador), não do admin |
| Limite por comprador | Opcional. Máximo de números por WhatsApp na rifa |
| Data do sorteio | Opcional. Pode ser alterada depois |
| Visibilidade | **Pública** (qualquer pessoa com o link) ou **Privada** (só o dono vê a página; ninguém mais abre o link nem reserva). Fotos de rifa privada só carregam para o dono logado |

Restrições de edição:

- **Quantidade e valor ficam travados** quando já existe pelo menos um número reservado ou pago (o formulário mostra os campos desabilitados e explica o motivo).
- Rifa **sorteada não pode mais ser editada** (o card "Editar dados da rifa" some).
- Rifa só pode ser **excluída se não tiver números pagos**. A exclusão apaga fotos e reservas e pede confirmação.

### Números e reservas (pedidos)

Cada reserva é um **pedido** com um ou mais números. A regra central:

> **O prazo é do comprador, não do admin.** O número fica ocupado **já no clique**. No tempo de reserva da rifa, o comprador
> informa nome e WhatsApp, paga e manda uma mensagem ao organizador pelo WhatsApp. Depois disso o admin confere no **próprio banco**
> se o PIX caiu, **sem prazo**, e confirma ou recusa. (Antes era o contrário: o admin tinha um prazo para aprovar.)

```
        clica no número        informa nome e WhatsApp     clica em "Avisar o organizador"   admin confirma
 (livre) ─────────────▶ guardado ───────────────────────▶ pendente ──────────────────────────▶ organizador avisado ─────────────▶ pago
                          │                                  │                                  │  (sem prazo)                    │
           prazo acabou ──┤                   prazo acabou ──┤                    admin recusa ──┤                admin desfaz ──┘
                          ▼                                  ▼                                  ▼                                  ▼
                       expirado                           expirado                          cancelado                          cancelado
     (números voltam a ficar disponíveis em todos esses casos)
```

| Status | Quem vê | O que significa |
|---|---|---|
| `held` (guardado) | Só o próprio comprador (os outros veem "reservado") | Clicou nos números, ainda não informou os dados. Pode soltar um número clicando de novo |
| `pending` (pendente) | Comprador e admin (aba "Aguardando" dos pedidos) | Dados informados; falta pagar e avisar o organizador |
| `proof_sent` (organizador avisado) | Comprador ("Aguardando confirmação", em uma linha com os números e quando avisou) e admin (aba "A conferir", com contador âmbar) | O relógio parou; o número fica ocupado até o admin confirmar ou recusar |
| `paid` (pago) | Todos | Pagamento confirmado |

- O prazo é contado **a partir do primeiro clique** e vale para todos os números do mesmo carrinho.
- Um número pertence a **no máximo um pedido ativo** por vez. Se dois compradores clicam no mesmo número, o segundo recebe aviso e a grade é atualizada.
- O **limite por comprador** é contado pelo **WhatsApp** (o comprador não tem conta). No clique, a página já soma o carrinho com os números dos pedidos ativos guardados neste navegador e avisa "Você já tem 2 números nesta rifa. O limite é 2 por pessoa." sem ocupar o número. Ao informar os dados, o servidor confere de novo somando tudo o que aquele WhatsApp tem na rifa (pega quem compra de outro aparelho).
- Pedidos `held` e `pending` expiram sozinhos ao fim do prazo. O servidor libera os números a cada 30s e antes de toda requisição.
- O sistema não recebe comprovante: o que para o relógio é o clique no botão do WhatsApp (o sistema não vê se a mensagem saiu). Quem confirma o pagamento é o admin, olhando o próprio extrato. Se o PIX não caiu, ele **recusa** o pedido.
- No código e na API o status continua `proof_sent` e a rota `/api/pedido/:token/comprovante` (nomes internos); a tela não fala mais em "comprovante".
- No sorteio, todos os pedidos ainda não pagos são **cancelados**.

### Pagamento

Cada rifa escolhe a forma de pagamento. **PIX + WhatsApp** é manual:

1. O comprador clica nos números: eles ficam guardados e a barra de baixo mostra "Finalize em …" com o tempo restante.
2. Em **Continuar**, informa nome e WhatsApp e vê o card "Falta o PIX" em "Seus números": "Finalize em …", o valor com os números, a chave PIX para copiar e o botão "Já paguei, avisar o organizador".
3. Copia a chave PIX e paga fora do sistema.
4. Toca em "Já paguei, avisar o organizador": o pedido vira a linha "Aguardando confirmação" (o relógio para) e abre a conversa com o administrador já com a mensagem pronta (nome, rifa, números, total e "Já fiz o PIX, pode conferir?"). Depois de confirmado, a linha vira "Pagamento confirmado".
5. O administrador confere no extrato do banco dele, sem prazo, e clica em **Confirmar pagamento** no painel (ou **Recusar**). Ele também pode confirmar um pedido ainda "Aguardando pagamento". Uma venda paga ainda pode ser **desfeita** enquanto a rifa estiver aberta.

**InfinitePay** (cada organizador usa a própria conta; o dinheiro cai direto nela):

1. Depois de informar nome e WhatsApp, o comprador vê o card "Falta pagar" com o valor, o prazo e o botão **Pagar agora**.
2. O botão pede ao servidor o link de pagamento do pedido (criado uma vez e reaproveitado) e leva o comprador à página da InfinitePay, onde ele paga com Pix ou cartão.
3. A confirmação é automática: a InfinitePay avisa o servidor (webhook) e devolve o comprador para a página da rifa. Nos dois casos o servidor **confere o pagamento direto na InfinitePay** antes de marcar como pago (o aviso não tem assinatura e não é confiável sozinho).
4. Pagamento que chega **depois do prazo**: se os números ainda estiverem livres, o pedido volta como pago. Se alguém já pegou um deles (ou a rifa já foi sorteada), o pedido fica como **pagamento para devolver**: o comprador vê "Pagamento fora do prazo · o organizador vai devolver" e o admin vê o card "Pagamentos para devolver" no painel, devolve pelo app da InfinitePay e clica em **Já devolvi**.
5. O admin ainda pode confirmar ou recusar na mão. Se confirmar na mão e o aviso da InfinitePay chegar depois, nada é cobrado em dobro.

### Sorteio

- Liberado quando a rifa está aberta, tem pelo menos 1 número pago e:
  - **todos os números estão pagos**, ou
  - **a data do sorteio chegou**.
- Na data, se a rifa não estiver completa, o painel avisa e o administrador pode **adiar a data** ou **sortear só entre os pagos**.
- Sempre há uma confirmação explicando o que vai acontecer (quantos pagos, quantos pendentes serão cancelados). **O sorteio não pode ser desfeito.**
- O ganhador é escolhido no servidor, de forma aleatória (criptograficamente segura), **apenas entre os números pagos**.
- Depois de confirmar ("Ir para o sorteio"), abre o **palco do sorteio** (`DrawRevealDialog`): tela cheia e opaca no verde da marca, com holofotes suaves, a capa e o título da rifa, uma **máquina de caça-níquel** (um rolo por dígito, com zeros à esquerda) e "N números concorrendo". Segue o visual do app: a máquina é um card branco, cada rolo é igual à casa de número da grade (fica com a borda verde ao parar) e, na revelação, máquina e rolos ganham o dourado do card do ganhador e da casa `.n.win`. **Não mostra valores, arrecadação, pedidos nem WhatsApp**, para o admin poder gravar a tela e mandar aos participantes.
  - No palco pronto: "← Voltar" (sai sem sortear), o botão **Sortear** e a opção de mostrar o nome do ganhador ou só o número (lembrada em `rifa:sorteio:mostrar-nome`; some depois que o sorteio começa). O sorteio só acontece no servidor no clique em **Sortear**.
  - Suspense: todos os rolos giram com o rufar por pelo menos ~1,8s (e até o servidor responder); depois param um de cada vez, da esquerda para a direita, com um "clunk" a cada parada. O último gira sozinho por ~0,8s e para mais devagar. Após ~0,45s de silêncio, a máquina fica dourada, com o número, o nome (se escolhido), a data/hora, fanfarra e confete (≈6s no total com 3 dígitos). A requisição sai no clique em **Sortear**: os rolos só mostram o resultado do servidor e não influenciam nada. Se der erro, o palco fecha e aparece o toast.
  - Esc volta (antes de sortear), não faz nada no meio do suspense e fecha depois da revelação. Ao fechar, a tela recarrega com o card do ganhador. A atualização automática fica pausada com o palco aberto (para não mostrar o ganhador antes da hora).
  - Som: o rufar é o `public/sounds/rufar_de_tambores.mp3` (2,1s, baixado quando a confirmação abre). Toca a primeira passada inteira e depois repete só o miolo da rolagem (1,0s–1,85s, cortado em cruzamento por zero), para a batida inicial e o decaimento final não se repetirem nos 4s; se trocar o arquivo, ajuste `DRUMROLL_LOOP_START`/`DRUMROLL_LOOP_END` em `useDrawSounds.js`. Se o arquivo não carregar, sai um rufar sintético. A fanfarra é sintetizada. Botão de mudo no diálogo, lembrado em `rifa:sorteio:mudo`.
  - Com `prefers-reduced-motion`: sem confete, sem giro, sem holofote varrendo e sem lâmpadas piscando; cada dígito aparece com fade no lugar do "?".
- Depois do sorteio: a rifa fica "Sorteada", o painel mostra o número, nome e WhatsApp do ganhador (com botão para avisá-lo), e a página pública mostra só o número sorteado.

### Privacidade

- A página pública **não mostra o nome de quem comprou**: um número ocupado aparece só como reservado ou pago, e o ganhador aparece só pelo número.
- O WhatsApp dos compradores **só o administrador vê**.
- Rifa **privada**: a página mostra o aviso "só você está vendo" para o dono; para os outros o link dá "Rifa não encontrada".
- Há uma página pública de **Política de Privacidade** em `/privacidade`.

### Comprador sem conta

- Os pedidos do comprador ficam guardados **no próprio navegador** (`localStorage`, chave `rifa:<slug>:pedidos`), e o carrinho com os números guardados em `rifa:<slug>:carrinho` (recarregar a página não perde a seleção). Em outro aparelho ele não verá a seção "Seus números".
- Nome e WhatsApp da última reserva são lembrados (`rifa:comprador`) e preenchem o formulário da próxima.
- Pedidos expirados ou cancelados **não aparecem**: somem da tela e do `localStorage` sozinhos. Se um pedido que estava na tela vence, aparece o toast "O tempo acabou e os números foram liberados."
- Número ocupado: "O número 19 já foi reservado. Escolha outro." (ou "já foi vendido", se estiver pago), sempre em toast.

### Suporte

- No fim da página pública da rifa (`/r/:slug`), inclusive quando a rifa não é encontrada, aparece "Ficou alguma dúvida? Fale com o **nosso suporte**". O link abre um e-mail para o suporte do Minha Rifa (`SUPPORT_EMAIL` em `shared/lib/contact.js`, o mesmo e-mail da Política de Privacidade, hoje `oliveira4labs@gmail.com`) com o assunto `Dúvida sobre a rifa "…"` e uma mensagem pronta: saudação, nome da rifa (quando existe), link da página e "Minha dúvida é: " para o comprador completar.
- É o suporte do sistema, não o organizador da rifa (o contato com o organizador continua no card "Seus números").

### Divulgação

- Cada rifa tem um link público `/r/<slug>` (slug aleatório de 10 caracteres).
- O painel oferece: copiar link, abrir, e uma **mensagem pronta** (com prévia) para copiar ou enviar pelo WhatsApp: título, primeira frase da descrição, valor, quantos números restam, data do sorteio e o link. Quando sobram 10 números ou menos, ela lista quais são.
- Rodando em `localhost`, o painel avisa que o link só abre naquele computador.

### Atualização automática

| Tela | Intervalo | Pausa quando |
|---|---|---|
| Gestão da rifa (`/gerenciar`) | 15 s | Há diálogo de confirmação ou o palco do sorteio aberto |
| Página pública (`/r/:slug`) | 20 s | O diálogo de reserva está aberto |
| Página pública, pedido ou carrinho vencido | 1 s | — (atualiza assim que a contagem chega a zero) |

Layout da gestão: resumo no topo; abaixo, no computador (≥ 820px), pedidos à esquerda e Sorteio em uma coluna de 320px (com anel verde quando liberado), os dois cards com a mesma altura; embaixo, Divulgação na largura toda, em duas colunas: o link à esquerda e a mensagem do WhatsApp à direita (depois do sorteio, só o link). Com a rifa sorteada, os pedidos também ocupam a largura toda. No celular fica tudo em uma coluna, na ordem Sorteio → Pedidos → Divulgação, e as abas dos pedidos viram três colunas iguais.

Na gestão, a atualização **não apaga o que o administrador está digitando** no formulário de edição nem na data do sorteio (ver [Estado do formulário de edição](#estado-do-formulário-de-edição)).
Na página pública, cada clique em um número já ocupa (ou solta) o número no servidor. Se outra pessoa pegou antes, aparece o aviso e a grade é atualizada.

### Formatação

- Números exibidos com zeros à esquerda conforme o total (`007` em uma rifa de 100).
- Valores em reais (`R$ 10,00`), datas em `dd/mm/aaaa hh:mm`, telefone `(11) 91234-5678`.
- Links de WhatsApp assumem DDI 55 quando o número tem até 11 dígitos e usam `api.whatsapp.com/send` (o `wa.me` estragava emojis da mensagem em alguns aparelhos).
- Quantidade de números, tempo de reserva e limite por pessoa usam `IntegerInput` (`shared/ui/components/MaskedInputs.jsx`): só aceita dígitos, mesmo colando texto. Não usa `type="number"`, que deixa digitar "e", "+", "-" e "," (e qualquer letra no Safari). Fora da faixa (ex.: quantidade menor que 2 ou maior que 5000), o navegador avisa ao enviar.
- Campos de formulário têm no mínimo 16px de fonte: abaixo disso o Safari do iPhone dá zoom ao focar e a tela fica ampliada depois.

---

## Arquitetura

### Visão geral

```
               ┌──────────── navegador ────────────┐
               │  React Router                     │
               │   ├─ /            LoginPage       │
               │   ├─ /painel      DashboardPage   │──┐
               │   ├─ /gerenciar   ManageRafflePage│  │ fetch /api/*
               │   ├─ /r/:slug     PublicRafflePage│  │ (JSON, cookie sid)
               │   └─ /privacidade PrivacyPage     │  │
               └───────────────────────────────────┘  │
                                                      ▼
                                       backend NestJS (apps/backend)
                                       serve também o dist/ em produção
```

SPA pura: o front não tem SSR. Em produção o backend devolve `index.html` para qualquer rota sem extensão e o React Router escolhe a tela.

### Estrutura de pastas

```
apps/frontend/
├── index.html               HTML base (só o <div id="root">)
├── vite.config.js           plugin React + proxy de /api e /uploads
└── src/
    ├── main.jsx             monta <App/> e importa o CSS global
    ├── app/                 composição da aplicação
    │   ├── App.jsx          BrowserRouter + providers (Toast, Confirm, RemoteConfig, Auth)
    │   ├── AppRoutes.jsx    tabela de rotas e guardas
    │   └── AdminLayout.jsx  topo com nome do usuário e "Sair"
    ├── pages/               uma tela por rota; só compõe features
    ├── features/            uma pasta por funcionalidade
    │   ├── auth/
    │   ├── raffles/
    │   ├── raffle-management/
    │   ├── public-raffle/
    │   └── remote-config/
    └── shared/              reutilizável, sem regra de negócio
        ├── api/             httpClient (fetch + ApiError)
        ├── lib/             funções puras: format, whatsapp, image, clipboard, storage, masks; contact (e-mail do suporte)
        ├── hooks/           useInterval, useNow, useCopy, useDocumentTitle
        ├── ui/
        │   ├── components/  Tag, ProgressBar, Chips, CopyBox, Countdown, Stat, Loading, ErrorCard, ExternalLink,
        │   │                CharCount · ClampedText (line-clamp + "Ver mais", mede com ResizeObserver)
        │   ├── feedback/    ToastProvider (sonner), ConfirmProvider, Dialog
        │   └── layout/      Topbar
        └── styles/global.css
```

### Camadas e dependências

```
pages  ──▶  features  ──▶  shared
  │            │
  └────────────┴──▶ app (só App/rotas importam pages)
```

- **`shared`** não importa nada de `features` nem de `pages`.
- **`features`** importam de `shared` e, quando faz sentido, de outra feature mais "base" (ex.: `raffle-management` usa `rafflesApi` e `RaffleForm` de `raffles`). Nunca importam de `pages`.
- **`pages`** só montam componentes e hooks das features; não chamam `fetch` nem guardam regra.

Dentro de cada feature, a mesma divisão:

| Pasta | Responsabilidade | Pode usar React? |
|---|---|---|
| `api/` | Funções que chamam o backend via `http` | Não |
| `model/` ou `lib/` | Regras puras, conversões, textos, persistência local | Não |
| `hooks/` | Estado, efeitos, polling, orquestração de ações | Sim |
| `components/` | Apresentação; recebem dados e callbacks por props | Sim |
| `context/` | Estado global da feature (`auth` e `remote-config`) | Sim |

### Features

#### `auth`

| Arquivo | Papel |
|---|---|
| `api/authApi.js` | `me`, `logout` e `GOOGLE_LOGIN_URL` (`/api/auth/google`, link comum, não é fetch) |
| `context/AuthContext.jsx` | `AuthProvider` + `useAuth()`: `user` (`undefined` = carregando, `null` = deslogado), `loading`, `logout` |
| `components/RouteGuards.jsx` | `RequireAuth` (rotas do admin) e `GuestOnly` (tela de entrada) |
| `components/AuthForm.jsx` | Botão "Entrar com Google", link da Política de Privacidade e toast do `?erro=` que volta do login (o card fica no `LoginPage`) |

#### `remote-config`

| Arquivo | Papel |
|---|---|
| `api/remoteConfigApi.js` | `get()` → `GET /api/config` |
| `context/RemoteConfigContext.jsx` | Carrega as chaves públicas uma vez ao abrir o app (`{}` se falhar) |

#### `raffles` — CRUD e formulário de rifa (usado no painel e na gestão)

| Arquivo | Papel |
|---|---|
| `api/rafflesApi.js` | `list`, `get`, `create`, `update`, `remove`, `draw` |
| `model/raffleFormModel.js` | `toFormValues(raffle)` (API → campos), `toPayload(values, photos)` (campos → API, valida o valor), `toPartialPayload` (salvar só um campo), `MAX_PHOTOS`, `RESERVE_UNITS` |
| `components/RaffleForm.jsx` | Formulário controlado; recebe `onSubmit`, `onDirty`, `locked` e `renderActions` |
| `components/PhotoPicker.jsx` | Adicionar/remover fotos (redimensiona no navegador) |
| `components/RaffleCard.jsx` | Item da lista "Minhas rifas" |

#### `raffle-management` — tela `/gerenciar`

| Arquivo | Papel |
|---|---|
| `api/ordersApi.js` | `approve`, `cancel` de pedidos |
| `model/raffleRules.js` | Regras puras: `drawStatus`, `drawConfirmText`, `shareMessage`, `freeNumbers`, `isLocked`, `publicRaffleUrl`, `winnerMessage` |
| `hooks/useManagedRaffle.js` | Carrega a rifa, faz polling e controla a "foto" usada pelo formulário de edição |
| `hooks/useDrawReveal.js` | Palco do sorteio: linha do tempo (fases `ready` → `spinning` → `silence` → `revealed`, com `stoppedCount` dizendo quantos rolos já pararam) e confete (`canvas-confetti` num canvas dentro do diálogo, porque o `<dialog>` modal fica acima de tudo). `open()` resolve `true` (sorteou) ou `false` (voltou sem sortear) ao fechar; `start()` é o botão "Sortear" |
| `hooks/useDrawSounds.js` | Web Audio: rufar (mp3 com loop no miolo ou sintético) que toca até o `stop()` devolvido, "clunk" de rolo parando, fanfarra e mudo. O `AudioContext` é criado/liberado no clique em "Sortear" e fechado ao sair da tela |
| `hooks/useRaffleActions.js` | Ações com confirmação + API + recarga + toast: aprovar, recusar/desfazer, salvar data, sortear, salvar edição, excluir |
| `components/*` | `RaffleSummary` (capa, título, etiquetas, preço/total/data, barra de progresso e contagens num card só), `OrdersPanel` (pedidos em abas: A conferir / Aguardando / Pagos; abre na primeira aba com pedido) com `OrderCard` (uma linha por pedido), `DrawSection` (coluna lateral), `ShareSection` (largura toda, link e mensagem lado a lado; a prévia da mensagem fica recolhida em "Ver a mensagem"), `DrawRevealDialog`/`SlotMachine` (rolos animados com Web Animations API), `WinnerCard`, `EditRaffleSection` |

#### `public-raffle` — tela `/r/:slug`

| Arquivo | Papel |
|---|---|
| `api/publicRaffleApi.js` | `get(slug)`, `hold`/`release(slug, { token, number })`, `reserve(slug, { token, name, phone })`, `getOrder(token)`, `proofSent(token)` |
| `lib/buyerStorage.js` | Tokens de pedidos, token do carrinho e dados do comprador no `localStorage` |
| `lib/support.js` | Link de e-mail do suporte com assunto e mensagem prontos (`supportEmailLink`; o e-mail vem de `shared/lib/contact.js`) |
| `hooks/usePublicRaffle.js` | Dados da rifa + pedidos do navegador, polling, `forgetOrder` |
| `hooks/useCart.js` | Carrinho no servidor: cada clique chama `hold`/`release` em fila (atualização otimista), limite por pessoa, ressincroniza em erro e esvazia quando o prazo acaba |
| `components/*` | `RaffleHero`, `Gallery`, `WinnerBanner`, `NumbersSection`/`NumberGrid`, `BuyBar`, `ReserveDialog`, `BuyerOrderCard`, `SupportFooter` |

### Estado

Sem Redux/Zustand/React Query. O estado fica onde é usado:

| Tipo | Onde |
|---|---|
| Usuário logado | `AuthContext` |
| Remote config | `RemoteConfigContext` |
| Carrinho do comprador | `useCart` (servidor + token em `localStorage`) |
| Toast e diálogo de confirmação | `ToastProvider` / `ConfirmProvider` (`useToast()`, `useConfirm()`). O toast usa a biblioteca [sonner](https://sonner.emilkowal.ski/), no topo da tela; `useToast()` continua sendo `toast(mensagem, isError)` |
| Dados de uma tela | Hook da feature (`useManagedRaffle`, `usePublicRaffle`) |
| Campos de formulário | Estado local do componente (`RaffleForm`, `ReserveDialog`, `DrawSection`) |
| Dados do comprador | `localStorage` via `buyerStorage` |

`useConfirm()` devolve `{ confirm, isOpen }`. `confirm(opts)` é uma Promise que resolve `true`/`false`, então as ações podem ser escritas em sequência:

```js
if (!(await confirm({ title: 'Excluir esta rifa?', text: '…', danger: true }))) return;
await rafflesApi.remove(id);
```

### Estado do formulário de edição

A tela de gestão atualiza a cada 15 s, mas o formulário "Editar dados da rifa" não pode perder o que está sendo digitado. Solução:

1. `useManagedRaffle` guarda, além de `data`, uma **foto** `form = { data, key }` usada só para preencher o formulário.
2. `EditRaffleSection` informa via `setFormBusy(open || dirty)` se o card está aberto ou alterado.
3. No polling, a foto só é renovada se o formulário **não** estiver ocupado. Ao renovar, `key` muda e o `RaffleForm` é recriado (`key={form.key}`) com os valores novos.
4. Depois de ações que mudam a rifa (salvar edição, salvar data, sortear), `refresh({ resetForm: true })` força a renovação.

`DrawSection` faz algo parecido: guarda o rascunho da data localmente e só sincroniza quando `raffle.draw_date` muda no servidor.

### Comunicação com a API

- [`shared/api/httpClient.js`](src/shared/api/httpClient.js) expõe `http.get/post/put/delete`, envia/recebe JSON e transforma respostas de erro em `ApiError` (`message`, `status`, `busy`).
- A autenticação usa o cookie `sid` (HttpOnly), enviado automaticamente pelo navegador; o front não manipula token.
- Mensagens de erro já vêm prontas em português do backend e são exibidas como toast (inclusive o 429 do limite por IP: "Muitas tentativas em pouco tempo…").
- `http.post(url, body, { keepalive: true })` é usado no aviso ao organizador, para a requisição terminar mesmo se o WhatsApp abrir e a página for para o fundo.

### Performance

- A grade pode ter até 5000 números. `NumberCell` é `memo` e o callback de clique é estável (via ref), então selecionar um número re-renderiza só a célula alterada.
- Contagens regressivas (`<Countdown>`) atualizam sozinhas sem re-renderizar a página inteira.

### Rotas

| Rota | Página | Acesso |
|---|---|---|
| `/` | `LoginPage` | Só deslogado (`GuestOnly`) |
| `/painel` | `DashboardPage` | Logado (`RequireAuth` + `AdminLayout`) |
| `/gerenciar?id=<id>` | `ManageRafflePage` | Logado |
| `/r/:slug` | `PublicRafflePage` | Público (rifa privada: só o dono) |
| `/privacidade` | `PrivacyPage` | Público |
| `*` | `NotFoundPage` | Público |

---

## Convenções

- **Componentes** em PascalCase, um por arquivo (exceto componentes visuais minúsculos em `shared/ui/components/index.jsx`). Exports nomeados, sem `default`.
- **Hooks** começam com `use` e ficam em `hooks/`.
- **Funções puras** (regras, formatação, textos) ficam fora de componentes, em `model/`/`lib/`, para poderem ser testadas sem React.
- **Estilo**: classes do `global.css` (`card`, `btn primary`, `stack`, `row between`…). Estilo inline só para ajustes pontuais herdados do layout original.
- **Textos** de interface em português; nomes de código em inglês.
- **Nova funcionalidade**: crie `features/<nome>/` com as subpastas necessárias; se precisar de rota, crie a página em `pages/` e registre em `app/AppRoutes.jsx`.
