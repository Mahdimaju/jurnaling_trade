export type AccountType = "standard" | "cent";
export type TradeDirection = "BUY" | "SELL";
export type TradeStatus = "planned" | "running" | "win" | "loss" | "breakeven";
export type MarketSession = "asian" | "london" | "new_york" | "overlap";
export type NewsTag =
  | "none"
  | "cpi"
  | "nfp"
  | "fomc"
  | "retail_sales"
  | "other";
export type EmotionTag =
  | "disciplined"
  | "fomo"
  | "revenge"
  | "hesitant"
  | "early_close";

export type PresetInstrumentId =
  | "XAUUSD"
  | "EURUSD"
  | "GBPUSD"
  | "USDJPY"
  | "CUSTOM";

export interface TradingProfile {
  id: string;
  initial_balance: number;
  account_type: AccountType;
  default_risk_pct: number;
  max_daily_loss_pct: number;
  updated_at: string;
}

export interface Trade {
  id: string;
  user_id: string;
  instrument: string;
  direction: TradeDirection;
  entry_price: number;
  stop_loss: number;
  take_profit: number | null;
  lot_size: number;
  risk_amount: number;
  rr_ratio: number;
  status: TradeStatus;
  pnl_amount: number | null;
  session: MarketSession;
  news_tag: NewsTag;
  emotion_tag: EmotionTag;
  notes: string;
  chart_image_url: string | null;
  traded_at: string;
  created_at: string;
}

export type TradeInput = Omit<Trade, "id" | "user_id" | "created_at">;

export interface CalcDraft {
  instrument: string;
  direction: TradeDirection;
  entry_price: number;
  stop_loss: number;
  take_profit: number | null;
  lot_size: number;
  risk_amount: number;
  rr_ratio: number;
}

export const DEFAULT_PROFILE: TradingProfile = {
  id: "local-profile",
  initial_balance: 1000,
  account_type: "standard",
  default_risk_pct: 1,
  max_daily_loss_pct: 3,
  updated_at: new Date().toISOString(),
};

export const SESSION_OPTIONS: { value: MarketSession; label: string }[] = [
  { value: "asian", label: "Asian" },
  { value: "london", label: "London" },
  { value: "new_york", label: "New York" },
  { value: "overlap", label: "Overlap" },
];

export const NEWS_OPTIONS: { value: NewsTag; label: string }[] = [
  { value: "none", label: "Tanpa Berita" },
  { value: "cpi", label: "US CPI" },
  { value: "nfp", label: "NFP" },
  { value: "fomc", label: "FOMC" },
  { value: "retail_sales", label: "Retail Sales" },
  { value: "other", label: "Lainnya" },
];

export const EMOTION_OPTIONS: { value: EmotionTag; label: string }[] = [
  { value: "disciplined", label: "Disiplin" },
  { value: "fomo", label: "FOMO" },
  { value: "revenge", label: "Revenge" },
  { value: "hesitant", label: "Ragu" },
  { value: "early_close", label: "Terlalu Cepat Close" },
];

export const STATUS_OPTIONS: { value: TradeStatus; label: string }[] = [
  { value: "planned", label: "Planned" },
  { value: "running", label: "Running" },
  { value: "win", label: "Win" },
  { value: "loss", label: "Loss" },
  { value: "breakeven", label: "Breakeven" },
];
