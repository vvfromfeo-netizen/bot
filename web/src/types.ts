export interface SubscriptionView {
  end_date: string;
  max_flats: number;
  active: boolean;
  free_plan: boolean;
}

export interface Landlord {
  user_id: number;
  created_at: string;
  is_active: number;
  end_date: string | null;
  max_flats: number | null;
  flat_count: number;
  tenant_count: number;
  total_balance: number;
  subscription_active: boolean;
  free_plan: boolean;
}

export interface Tenant {
  user_id: number;
  created_at: string;
  is_active: number;
  flat_id: number | null;
  flat_name: string | null;
  admin_user_id: number | null;
  landlord_active: number | null;
}

export interface Flat {
  id: number;
  name: string;
  rent_enabled: number;
  rent_amount: number;
  balance: number;
  admin_user_id: number | null;
  created_at: string;
  owner_active?: number | null;
  tenant_count?: number;
  active_tenant_count?: number;
}

export interface TenantBrief {
  user_id: number;
  is_active: number;
  created_at: string;
  flat_name?: string | null;
}

export interface Transaction {
  id: number;
  flat_id: number;
  month: string;
  amount: number;
  type: 'accrual' | 'payment' | 'initial' | string;
  description: string | null;
  created_at: string;
  flat_name?: string;
  admin_user_id?: number | null;
}

export interface LandlordDetail {
  landlord: { user_id: number; created_at: string; is_active: boolean };
  subscription: SubscriptionView | null;
  flats: Flat[];
  tenants: TenantBrief[];
  transactions: Transaction[];
}

export interface Tariff {
  id: number;
  flat_id: number;
  water: number;
  electricity_threshold1: number;
  electricity_tariff1: number;
  electricity_threshold2: number;
  electricity_tariff2: number;
  electricity_tariff3: number;
  gas: number;
  tko: number;
  uk: number;
  caprepair: number;
  effective_from: string;
  created_at: string;
}

export interface Reading {
  id: number;
  flat_id: number;
  month: string;
  electricity: number | null;
  water: number | null;
  gas: number | null;
  submitted_at: string;
  updated_at?: string;
}

export interface FlatDetail {
  flat: Flat;
  owner: { user_id: number; role?: string; is_active?: number } | null;
  tariffs: Tariff[];
  readings: Reading[];
  transactions: Transaction[];
  tenants: TenantBrief[];
}

export interface Overview {
  landlords: number;
  activeLandlords: number;
  tenants: number;
  activeTenants: number;
  flats: number;
  activeSubs: number;
  totalDebt: number;
  totalOverpay: number;
  activeInvites: number;
  monthReadings: number;
  monthTransactions: number;
  monthPaid: number;
  month: string;
}

export interface Invite {
  id: number;
  token: string;
  role: string;
  flat_id: number | null;
  created_at: string;
  expires_at: string | null;
  used: number;
  sub_end_date: string | null;
  sub_max_flats: number | null;
  link: string;
}

export interface Me {
  user_id: number;
  role: string;
  first_name: string;
  last_name: string;
  username: string;
  webapp_url: string;
}
