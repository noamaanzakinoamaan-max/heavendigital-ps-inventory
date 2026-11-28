// Types mirror the live Supabase schema (see supabase/migrations).
// NOTE: passwords live only in accounts.password_enc and are NEVER selected into app payloads.

export interface GameRow {
  id: string;
  name: string;
  game_id: string | null; // PSN title id, e.g. PPSA01234
  console: string | null;
  region: string | null;
  created_at: string;
}

export interface SellerRow {
  id: string;
  name: string;
  contact: string | null;
  email: string | null;
  notes: string | null;
  created_at: string;
}

export interface CustomerRow {
  id: string;
  name: string;
  whatsapp: string | null;
  email: string | null;
  notes: string | null;
  created_at: string;
}

export interface AccountSafeRow {
  id: string;
  account_code: string;
  game_id: string | null;
  game_name: string;
  game_code: string | null;
  console: string | null;
  access_type: string | null;
  seller_id: string | null;
  seller_name: string | null;
  seller_contact: string | null;
  purchase_date: string | null;
  purchase_price: number;
  amount_paid: number;
  login_email: string;
  psn_profile_name: string | null;
  verification_status: string;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  has_password: boolean;
}

export interface AssignmentRow {
  id: string;
  account_id: string;
  customer_id: string | null;
  customer_name: string;
  whatsapp: string | null;
  order_id: string | null;
  amount_received: number;
  assignment_date: string;
  access_type: string | null;
  status: string;
  notes: string | null;
  created_at: string;
}

export interface AssignmentWithAccount extends AssignmentRow {
  account_code?: string | null;
  game_name?: string | null;
  psn_profile_name?: string | null;
}

export interface PaymentRow {
  id: string;
  seller_id: string | null;
  account_id: string | null;
  amount: number;
  paid: number;
  status: string;
  paid_at: string | null;
  created_at: string;
}

export interface AccountProfitRow {
  id: string;
  account_code: string;
  game_name: string;
  psn_profile_name: string | null;
  login_email: string;
  purchase_price: number;
  amount_paid: number;
  revenue: number;
  gross_profit: number;
  assignment_count: number;
}

export interface SellerSummaryRow {
  id: string;
  name: string;
  contact: string | null;
  account_count: number;
  total_spending: number;
  total_paid: number;
  pending: number;
}
