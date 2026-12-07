import { GetSessionUserUseCase } from './auth/use-cases/get-session-user.use-case.js';
import { GoogleLoginUseCase } from './auth/use-cases/google-login.use-case.js';
import { LogoutUseCase } from './auth/use-cases/logout.use-case.js';
import { PurgeExpiredSessionsUseCase } from './auth/use-cases/purge-expired-sessions.use-case.js';
import { StartGoogleLoginUseCase } from './auth/use-cases/start-google-login.use-case.js';
import { AuthorizePrivatePhotoUseCase } from './photos/use-cases/authorize-private-photo.use-case.js';
import { ApproveOrderUseCase } from './orders/use-cases/approve-order.use-case.js';
import { CancelOrderUseCase } from './orders/use-cases/cancel-order.use-case.js';
import { ExpireOrdersUseCase } from './orders/use-cases/expire-orders.use-case.js';
import { MarkRefundedUseCase } from './orders/use-cases/mark-refunded.use-case.js';
import { ConfirmOnlinePaymentUseCase } from './public-raffle/use-cases/confirm-online-payment.use-case.js';
import { GetBuyerOrderUseCase } from './public-raffle/use-cases/get-buyer-order.use-case.js';
import { GetPublicRaffleUseCase } from './public-raffle/use-cases/get-public-raffle.use-case.js';
import { HoldNumberUseCase } from './public-raffle/use-cases/hold-number.use-case.js';
import { MarkProofSentUseCase } from './public-raffle/use-cases/mark-proof-sent.use-case.js';
import { ReleaseNumberUseCase } from './public-raffle/use-cases/release-number.use-case.js';
import { ReserveNumbersUseCase } from './public-raffle/use-cases/reserve-numbers.use-case.js';
import { StartOnlinePaymentUseCase } from './public-raffle/use-cases/start-online-payment.use-case.js';
import { GetPublicConfigUseCase } from './remote-config/use-cases/get-public-config.use-case.js';
import { CreateRaffleUseCase } from './raffles/use-cases/create-raffle.use-case.js';
import { DeleteRaffleUseCase } from './raffles/use-cases/delete-raffle.use-case.js';
import { DrawRaffleUseCase } from './raffles/use-cases/draw-raffle.use-case.js';
import { GetRaffleDetailsUseCase } from './raffles/use-cases/get-raffle-details.use-case.js';
import { ListMyRafflesUseCase } from './raffles/use-cases/list-my-raffles.use-case.js';
import { UpdateRaffleUseCase } from './raffles/use-cases/update-raffle.use-case.js';

export const USE_CASES = [
  StartGoogleLoginUseCase,
  GoogleLoginUseCase,
  LogoutUseCase,
  GetSessionUserUseCase,
  PurgeExpiredSessionsUseCase,
  ListMyRafflesUseCase,
  CreateRaffleUseCase,
  GetRaffleDetailsUseCase,
  UpdateRaffleUseCase,
  DeleteRaffleUseCase,
  DrawRaffleUseCase,
  ApproveOrderUseCase,
  CancelOrderUseCase,
  ExpireOrdersUseCase,
  MarkRefundedUseCase,
  GetPublicRaffleUseCase,
  HoldNumberUseCase,
  ReleaseNumberUseCase,
  ReserveNumbersUseCase,
  GetBuyerOrderUseCase,
  MarkProofSentUseCase,
  StartOnlinePaymentUseCase,
  ConfirmOnlinePaymentUseCase,
  AuthorizePrivatePhotoUseCase,
  GetPublicConfigUseCase,
];
