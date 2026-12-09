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

export interface LookupMst {
  lookup_no: number;
  lookup_name: string;
  description: string | null;
  lookup_flag: string;
  active_status: number | null;
  entered_by: number | null;
  entry_timestamp: string | null;
  updated_by: number | null;
  update_timestamp: string | null;
  company_no: number;
  child_count: number;
  active_child_count: number;
}

export interface LookupMstPayload {
  lookup_name: string;
  description: string | null;
  lookup_flag: string;
  active_status: boolean;
}

export interface LookupChd {
  lookupchd_no: number;
  lookup_no: number | null;
  chd_name: string;
  minval: string | number | null;
  maxval: string | number | null;
  sl_no: number | null;
  chd_flg: string | null;
  value_type: string | null;
  chd_code: string | null;
  description: string | null;
  active_status: number | null;
  entered_by: number | null;
  entry_timestamp: string | null;
  updated_by: number | null;
  update_timestamp: string | null;
  company_no: number;
}

export interface LookupChdPayload {
  chd_name: string;
  chd_code: string | null;
  sl_no: number | null;
  minval: number | null;
  maxval: number | null;
  chd_flg: string | null;
  value_type: string | null;
  description: string | null;
  active_status: boolean;
}

export interface LookupMstDetail extends LookupMst {
  children: LookupChd[];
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

export interface CompanyInfo {
  company_id: number;
  company_name: string | null;
  area_code: string | null;
  corporate_no: string | null;
  acount_code: string | null;
  circel: string | null;
  organigation_type: string | null;
  tax_type: string | null;
  ob_type: string | null;
  bussiness_address: string | null;
  bussiness_email: string | null;
  bussiness_phone: string | null;
  bussiness_fax: string | null;
  headoffice_address: string | null;
  headoffice_phone: string | null;
  headoffice_fax: string | null;
  headoffice_email: string | null;
  factory_address: string | null;
  factory_email: string | null;
  factory_phone: string | null;
  factory_fax: string | null;
  md_address: string | null;
  md_email: string | null;
  md_phone: string | null;
  md_fax: string | null;
  registration_type: string | null;
  bin_no: string | null;
  previous_enlistment_no: string | null;
  curr_ob_bal_vat: string | number | null;
  curr_ob_bal_sd: string | number | null;
  curr_ob_bal_dt: string | null;
  active_status: number | null;
  entered_by: number | null;
  entry_timestamp: string | null;
  updated_by: number | null;
  update_timestamp: string | null;
  company_no: number;
}

export interface CompanyInfoPayload {
  company_name: string;
  area_code: string | null;
  corporate_no: string | null;
  acount_code: string | null;
  circel: string | null;
  organigation_type: string | null;
  tax_type: string | null;
  ob_type: string | null;
  bussiness_address: string | null;
  bussiness_email: string | null;
  bussiness_phone: string | null;
  bussiness_fax: string | null;
  headoffice_address: string | null;
  headoffice_phone: string | null;
  headoffice_fax: string | null;
  headoffice_email: string | null;
  factory_address: string | null;
  factory_email: string | null;
  factory_phone: string | null;
  factory_fax: string | null;
  md_address: string | null;
  md_email: string | null;
  md_phone: string | null;
  md_fax: string | null;
  registration_type: string | null;
  bin_no: string | null;
  previous_enlistment_no: string | null;
  curr_ob_bal_vat: number | null;
  curr_ob_bal_sd: number | null;
  curr_ob_bal_dt: string | null;
  active_status: boolean;
}

export interface CurrencyInfo {
  currency_no: number;
  currency_name: string | null;
  currency_code: string | null;
  country_code: string | null;
  default_rate: string | number | null;
  rate_date: string | null;
  symbol_text: string | null;
  symbol_image_base64: string | null;
  base_currency: number | null;
  active_status: number | null;
  entered_by: number | null;
  entry_timestamp: string | null;
  updated_by: number | null;
  update_timestamp: string | null;
  company_no: number;
}

export interface CurrencyInfoPayload {
  currency_name: string;
  currency_code: string | null;
  country_code: string | null;
  default_rate: number | null;
  rate_date: string | null;
  symbol_text: string | null;
  symbol_image_base64: string | null;
  base_currency: boolean;
  active_status: boolean;
}

export interface LovOption {
  value: string;
  label: string;
}

export interface ItemLovsResponse {
  hs_codes: LovOption[];
  prod_types: LovOption[];
  pack_mat_types: LovOption[];
  uoms: LovOption[];
  low_uoms: LovOption[];
  blisters: LovOption[];
}

export interface ItemInfo {
  item_no: number;
  item_code: string | null;
  item_name_local: string;
  item_name_foreign: string | null;
  hs_code: string | null;
  item_type: string;
  rm_type: string | null;
  uom_no: string;
  unit_price_local: string | number | null;
  unit_price_foreign: string | number | null;
  unit_price_tender: string | number | null;
  rough_price: string | number | null;
  prod_type_no: string | null;
  pack_mat_type: string | null;
  ref_item_no: string | null;
  vat_type: string | null;
  sales_local_vat_pct: string | number | null;
  sales_export_vat_pct: string | number | null;
  purchase_local_vat_pct: string | number | null;
  purchase_import_vat_pct: string | number | null;
  sales_local_vat_amt: string | number | null;
  sales_export_vat_amt: string | number | null;
  purchase_local_vat_amt: string | number | null;
  purchase_import_vat_amt: string | number | null;
  sd_flag: string | null;
  sd_pct: string | number | null;
  sd_amt: string | number | null;
  vat_flag: number | null;
  rebatable: number | null;
  pack_size_local: string | null;
  pack_size_foreign: string | null;
  pack_size_sample: string | null;
  low_uom_no: string | null;
  conv_qty: string | number | null;
  item_code_ho: string | null;
  blister_no: string | null;
  nature_id: string | null;
  branch_flag: string | null;
  prod_grade: string | null;
  prod_size: string | null;
  exempt_flg: number | null;
  othrebt_flag: number | null;
  item_flag: number | null;
  stop_flag: number | null;
  symbol_image_base64: string | null;
  sl_no: number | null;
  active_status: number | null;
  entered_by: number | null;
  entry_timestamp: string | null;
  updated_by: number | null;
  update_timestamp: string | null;
  company_no: number;
}

export interface ItemInfoPayload {
  item_code: string | null;
  item_name_local: string;
  item_name_foreign: string | null;
  hs_code: string | null;
  item_type: string;
  rm_type: string | null;
  uom_no: string;
  unit_price_local: number | null;
  unit_price_foreign: number | null;
  unit_price_tender: number | null;
  rough_price: number | null;
  prod_type_no: string | null;
  pack_mat_type: string | null;
  ref_item_no: string | null;
  vat_type: string | null;
  sales_local_vat_pct: number | null;
  sales_export_vat_pct: number | null;
  purchase_local_vat_pct: number | null;
  purchase_import_vat_pct: number | null;
  sales_local_vat_amt: number | null;
  sales_export_vat_amt: number | null;
  purchase_local_vat_amt: number | null;
  purchase_import_vat_amt: number | null;
  sd_flag: boolean;
  sd_pct: number | null;
  sd_amt: number | null;
  vat_flag: boolean;
  rebatable: boolean;
  pack_size_local: string | null;
  pack_size_foreign: string | null;
  pack_size_sample: string | null;
  low_uom_no: string | null;
  conv_qty: number | null;
  item_code_ho: string | null;
  blister_no: string | null;
  nature_id: string | null;
  branch_flag: string | null;
  prod_grade: string | null;
  prod_size: string | null;
  exempt_flg: boolean;
  othrebt_flag: boolean;
  item_flag: boolean;
  stop_flag: boolean;
  symbol_image_base64: string | null;
  sl_no: number | null;
  active_status: boolean;
}
