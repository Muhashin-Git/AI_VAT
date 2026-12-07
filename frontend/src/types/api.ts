export interface Branch {
  code: string;
  label: string;
}

export interface SessionUser {
  employee_no: number;
  user_name: string;
  full_name: string;
  company_no: number;
  branch_code: string;
  branch_name: string;
}

export interface LoginPayload {
  user_name: string;
  security_word: string;
  branch_code: string;
  remember_me: boolean;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: SessionUser;
}

export interface NavMenuItem {
  id: string;
  title: string;
  level: number;
  icon?: string;
  href?: string;
  children?: NavMenuItem[];
}

export interface MenuResponse {
  user: SessionUser;
  menu: NavMenuItem[];
}

export interface UserGroup {
  group_no: number;
  group_name: string | null;
  group_slno: number | null;
  group_description: string | null;
  active_status: number | null;
  entered_by: number | null;
  entry_timestamp: string | null;
  updated_by: number | null;
  update_timestamp: string | null;
  company_no: number;
}

export interface UserGroupPayload {
  group_name: string;
  group_slno: number | null;
  group_description: string | null;
  active_status: boolean;
}

export interface VatCalcPayload {
  base_amount: number;
  sd_rate: number;
  vat_rate: number;
}

export interface VatCalcResponse {
  base_amount: string;
  sd_amount: string;
  vatable_amount: string;
  vat_amount: string;
  total_amount: string;
}
