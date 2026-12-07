export interface InfinitePayResponse {
  status: number;
  body: Record<string, unknown> | null;
}

export interface InfinitePayLinkItem {
  quantity: number;
  price: number;
  description: string;
}

export interface InfinitePayLinkBody {
  handle: string;
  items: InfinitePayLinkItem[];
  order_nsu: string;
  redirect_url: string;
  webhook_url?: string;
}
