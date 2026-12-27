const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000/api/v1";
const APP_MODE =
  process.env.NEXT_PUBLIC_PANEL_MODE === "seller" ? "seller" : "main";
const APP_NAME = APP_MODE === "seller" ? "seller" : "admin";
const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? "2.1.0";

interface ApiErrorPayload {
  message?: string;
  errors?: Record<string, string[]>;
}

export class ApiValidationError extends Error {
  errors: Record<string, string[]>;
  constructor(message: string, errors: Record<string, string[]> = {}) {
    super(message);
    this.name = "ApiValidationError";
    this.errors = errors;
  }
}

export function getAccessToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  return (
    window.localStorage.getItem("bd_token") ??
    window.sessionStorage.getItem("bd_token")
  );
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  mobile?: string | null;
}

export interface ProductVariantInput {
  id?: string;
  name: string;
  sku: string;
  attributes?: Record<string, string>;
  image_path?: string | null;
  weight_grams?: number | null;
  price: number;
  compare_at_price?: number | null;
  warranty?: string;
  stock?: number;
  low_stock_threshold?: number;
  seller_id?: string;
}

export interface ProductSeoInput {
  meta_title?: string;
  meta_description?: string;
  focus_keyphrase?: string;
  keyphrase_synonyms?: string[];
  canonical_url?: string;
  robots_index?: boolean;
  robots_follow?: boolean;
  robots_noarchive?: boolean;
  robots_nosnippet?: boolean;
  robots_noimageindex?: boolean;
  is_cornerstone?: boolean;
  og_title?: string;
  og_description?: string;
  og_image?: string;
  twitter_card?: string;
  twitter_title?: string;
  twitter_description?: string;
  twitter_image?: string;
  schema_type?: string;
  schema_json?: Record<string, unknown> | null;
  breadcrumb_title?: string;
  sitemap_priority?: number;
  sitemap_changefreq?: string;
  exclude_from_sitemap?: boolean;
  title?: string;
  description?: string;
  robots?: string;
}

export interface ProductRow {
  id: string;
  bulk_revision?: string;
  name: string;
  slug: string;
  sku?: string | null;
  pricing_reference?: string | null;
  auto_pricing_enabled?: boolean;
  buy_price?: number | null;
  min_profit?: number | null;
  price_source?: string | null;
  pricing_updated_at?: string | null;
  product_type?: string;
  short_description?: string | null;
  description?: string | null;
  expert_review?: string | null;
  highlights?: string[];
  faq?: Array<{ question?: string; answer?: string }>;
  custom_tabs?: Array<{ title?: string; content?: string }>;
  video_urls?: string[];
  review_summary?: Record<string, unknown>;
  authenticity?: string;
  return_policy?: string | null;
  thumbnail_path?: string | null;
  gallery?: string[];
  specifications?: Record<string, unknown>;
  attributes?: Record<string, unknown>;
  dimensions?: Record<string, unknown> | null;
  purchase_note?: string | null;
  badge_text?: string | null;
  catalog_visibility?: string;
  catalog_order?: number;
  commerce_options?: Record<string, unknown>;
  shipping_options?: Record<string, unknown>;
  tax_options?: Record<string, unknown>;
  linked_products?: Record<string, unknown> | string[];
  search_keywords?: string[];
  sale_starts_at?: string | null;
  sale_ends_at?: string | null;
  sale_countdown_enabled?: boolean;
  is_featured?: boolean;
  allow_reviews?: boolean;
  is_virtual?: boolean;
  is_downloadable?: boolean;
  download_files?: Array<Record<string, unknown>>;
  status: "draft" | "published" | "archived" | string;
  brand?: {
    id?: string;
    name?: string | null;
    slug?: string | null;
    logo_path?: string | null;
  } | null;
  category?: {
    id?: string;
    name?: string | null;
    slug?: string | null;
    image_path?: string | null;
  } | null;
  seo?: ProductSeoInput | null;
  variants?: Array<{
    id: string;
    name: string;
    sku: string;
    attributes?: Record<string, string>;
    image_path?: string | null;
    weight_grams?: number | null;
    is_active?: boolean;
    offers?: Array<{
      id: string;
      status?: string;
      inventories?: Array<{
        id: string;
        warehouse_id: string;
        stock: number;
        reserved: number;
        low_stock_threshold: number;
      }>;
      price: number;
      compare_at_price?: number | null;
      warranty?: string | null;
      stock?: number;
      low_stock_threshold?: number;
      seller?: { id: string; name: string } | null;
    }>;
  }>;
  warranties?: ProductWarrantyAssignment[];
  published_at?: string | null;
  updated_at?: string | null;
  price?: number | null;
  compare_at_price?: number | null;
  stock?: number | null;
  seller_count?: number;
  best_offer?: {
    id: string;
    price: number;
    compare_at_price?: number | null;
    stock?: number;
    low_stock_threshold?: number;
    is_active?: boolean;
    seller?: { id: string; name: string } | null;
  } | null;
  rating_average?: number;
  reviews_count?: number;
  deleted_at?: string | null;
}

export interface WarrantyRow {
  id: string;
  name: string;
  code: string;
  provider_name?: string | null;
  description?: string | null;
  duration_months?: number | null;
  pricing_type: "fixed" | "percent";
  amount: number;
  min_amount?: number | null;
  max_amount?: number | null;
  is_active: boolean;
  position: number;
}
export interface ProductWarrantyAssignment extends WarrantyRow {
  price?: number;
  is_default?: boolean;
}

export interface CatalogOption {
  id: string;
  name: string;
  slug: string;
}

export interface CatalogOptions {
  categories: CatalogOption[];
  brands: CatalogOption[];
}

export interface Paginated<T> {
  data: T[];
  meta?: {
    current_page?: number;
    last_page?: number;
    per_page?: number;
    total?: number;
  };
}

export interface PublicSettings {
  [key: string]: unknown;
}

export async function login(
  identifier: string,
  password: string,
): Promise<{ token: string; user: AuthUser }> {
  return api<{ token: string; user: AuthUser }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({
      identifier,
      password,
      device_name: `${APP_MODE}-web`,
    }),
  });
}

export async function requestOtp(
  identifier: string,
): Promise<{ message: string; debug_code?: string | null }> {
  return api<{ message: string; debug_code?: string | null }>(
    "/auth/otp/request",
    {
      method: "POST",
      body: JSON.stringify({ identifier }),
    },
  );
}

export async function verifyOtp(
  identifier: string,
  code: string,
): Promise<{ token: string; user: AuthUser }> {
  return api<{ token: string; user: AuthUser }>("/auth/otp/verify", {
    method: "POST",
    body: JSON.stringify({
      identifier,
      code,
      device_name: `${APP_MODE}-web-otp`,
    }),
  });
}

export async function currentUser(): Promise<AuthUser> {
  const payload = await api<{ data: AuthUser }>("/auth/me");
  return payload.data;
}

export async function logout(): Promise<void> {
  await api("/auth/logout", { method: "POST" });
}

export async function publicSettings(): Promise<PublicSettings> {
  const payload = await api<{ data: PublicSettings }>("/settings/public");
  return payload.data;
}

export async function updateSettings(
  items: Array<{ key: string; value: unknown }>,
): Promise<{ data: PublicSettings }> {
  return api<{ data: PublicSettings }>("/admin/settings", {
    method: "PUT",
    body: JSON.stringify({ items }),
  });
}

export async function settingsGroup(group: string): Promise<PublicSettings> {
  const payload = await api<{ data: PublicSettings }>(
    `/admin/settings/${encodeURIComponent(group)}`,
  );
  return payload.data;
}

export async function adminProducts(
  params: Record<string, string | number | undefined> = {},
): Promise<Paginated<ProductRow>> {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") query.set(key, String(value));
  });

  return api<Paginated<ProductRow>>(`/admin/products?${query.toString()}`);
}

export async function catalogOptions(): Promise<CatalogOptions> {
  return api<CatalogOptions>("/admin/catalog/options");
}

export interface ProductInput {
  category_id: string;
  brand_id?: string;
  name: string;
  slug?: string;
  sku?: string;
  pricing_reference?: string | null;
  auto_pricing_enabled?: boolean;
  buy_price?: number | null;
  min_profit?: number | null;
  product_type?: "simple" | "variable" | "virtual" | "downloadable";
  short_description?: string;
  description?: string;
  expert_review?: string;
  highlights?: string[];
  faq?: Array<{ question?: string; answer?: string }>;
  custom_tabs?: Array<{ title?: string; content?: string }>;
  video_urls?: string[];
  review_summary?: Record<string, unknown>;
  authenticity?: string;
  return_policy?: string;
  thumbnail_path?: string;
  gallery?: string[];
  specifications?: Record<string, unknown>;
  attributes?: Record<string, unknown>;
  dimensions?: Record<string, unknown>;
  purchase_note?: string;
  badge_text?: string;
  catalog_visibility?: "visible" | "catalog" | "search" | "hidden";
  catalog_order?: number;
  commerce_options?: Record<string, unknown>;
  shipping_options?: Record<string, unknown>;
  tax_options?: Record<string, unknown>;
  linked_products?: Record<string, unknown> | string[];
  search_keywords?: string[];
  sale_starts_at?: string | null;
  sale_ends_at?: string | null;
  sale_countdown_enabled?: boolean;
  is_featured?: boolean;
  allow_reviews?: boolean;
  is_virtual?: boolean;
  is_downloadable?: boolean;
  download_files?: Array<Record<string, unknown>>;
  status?: "draft" | "published" | "archived";
  published_at?: string | null;
  variants?: ProductVariantInput[];
  warranties?: Array<{
    warranty_id: string;
    pricing_type?: "fixed" | "percent" | null;
    amount?: number | null;
    max_amount?: number | null;
    is_default?: boolean;
    position?: number;
  }>;
  seo?: ProductSeoInput;
  offer?: {
    price: number;
    compare_at_price?: number | null;
    warranty?: string;
    stock?: number;
    variant_name?: string;
    variant_sku?: string;
  };
}

export async function adminProduct(id: string): Promise<ProductRow> {
  return (
    await api<{ data: ProductRow }>(`/admin/products/${encodeURIComponent(id)}`)
  ).data;
}

export async function createProduct(
  input: ProductInput,
): Promise<{ data: ProductRow }> {
  return api<{ data: ProductRow }>("/admin/products", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateProduct(
  id: string,
  input: Partial<ProductInput>,
): Promise<{ data: ProductRow }> {
  return api<{ data: ProductRow }>(
    `/admin/products/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      body: JSON.stringify(input),
    },
  );
}

export async function deleteProduct(id: string): Promise<void> {
  return api(`/admin/products/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function restoreProduct(id: string): Promise<ProductRow> {
  return (
    await api<{ data: ProductRow }>(
      `/admin/products/${encodeURIComponent(id)}/restore`,
      { method: "POST" },
    )
  ).data;
}

export async function forceDeleteProduct(id: string): Promise<void> {
  return api(`/admin/products/${encodeURIComponent(id)}/force`, {
    method: "DELETE",
  });
}

export interface DalgaProductPreview {
  reference: string;
  category?: string | null;
  name?: string | null;
  sku?: string | null;
  brand?: string | null;
  description?: string | null;
  specifications?: Record<string, unknown> | Array<unknown> | null;
  gallery?: string[];
  buy_price?: number | null;
  sell_price?: number | null;
  buy_source?: string | null;
  sell_source?: string | null;
  image?: string | null;
  raw?: unknown;
}

export async function dalgaProductPreview(input: {
  reference: string;
  category: string;
  buy_sources?: string[];
  sell_sources?: string[];
}): Promise<DalgaProductPreview> {
  return (
    await api<{ data: DalgaProductPreview }>("/admin/products/dalga-preview", {
      method: "POST",
      body: JSON.stringify(input),
    })
  ).data;
}

export async function bulkUpdateProducts(
  ids: string[],
  changes: Record<string, unknown>,
): Promise<{ updated: number; message: string }> {
  return api<{ updated: number; message: string }>(
    "/admin/products/bulk-update",
    {
      method: "POST",
      body: JSON.stringify({ ids, changes }),
    },
  );
}

export async function downloadProductsExport(
  params: Record<string, string | undefined> = {},
): Promise<{ blob: Blob; extension: "xlsx" | "csv" }> {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) query.set(key, value);
  });
  const response = await fetch(
    `${API_BASE_URL}/admin/products/export?${query.toString()}`,
    {
      headers: {
        Accept: "text/csv",
        "X-App-Name": APP_NAME,
        "X-App-Platform": "web",
        "X-App-Version": APP_VERSION,
        ...(getAccessToken()
          ? { Authorization: `Bearer ${getAccessToken()}` }
          : {}),
      },
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error("دریافت خروجی محصولات انجام نشد.");
  }

  const contentType = response.headers.get("content-type") ?? "";
  return {
    blob: await response.blob(),
    extension: contentType.includes("spreadsheetml") ? "xlsx" : "csv",
  };
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const accessToken = getAccessToken();
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-App-Name": APP_NAME,
        "X-App-Platform": "web",
        "X-App-Version": APP_VERSION,
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new ApiValidationError(
      "ارتباط با سرور برقرار نشد. اتصال اینترنت و در دسترس بودن سرور را بررسی کنید.",
    );
  }

  if (!response.ok) {
    const payload = (await response
      .json()
      .catch(() => ({}))) as ApiErrorPayload;
    throw new ApiValidationError(
      payload.message ?? "خطایی در ارتباط با سرور رخ داد.",
      payload.errors ?? {},
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export interface ContentRow {
  id: string;
  title: string;
  slug: string;
  status: string;
  published_at?: string | null;
  updated_at?: string | null;
  deleted_at?: string | null;
  views_count?: number;
  likes_count?: number;
  author?: { id?: string; name?: string; avatar_path?: string | null } | null;
  last_editor?: {
    id?: string;
    name?: string;
    avatar_path?: string | null;
    edited_at?: string | null;
  } | null;
  type?: { id?: string; key?: string; name?: string } | null;
  seo?: { score?: number | null } | null;
}

export async function adminContents(
  params: Record<string, string | number | undefined> = {},
): Promise<Paginated<ContentRow>> {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") query.set(key, String(value));
  });
  return api<Paginated<ContentRow>>(`/admin/contents?${query.toString()}`);
}

export async function deleteContent(id: string): Promise<void> {
  return api(`/admin/contents/${encodeURIComponent(id)}`, { method: "DELETE" });
}
export async function restoreContent(id: string): Promise<ContentRow> {
  return (
    await api<{ data: ContentRow }>(
      `/admin/contents/${encodeURIComponent(id)}/restore`,
      { method: "POST" },
    )
  ).data;
}
export async function forceDeleteContent(id: string): Promise<void> {
  return api(`/admin/contents/${encodeURIComponent(id)}/force`, {
    method: "DELETE",
  });
}

export interface DashboardData {
  sales_today: number;
  sales_month: number;
  orders_today: number;
  pending_orders: number;
  products: number;
  published_products: number;
  products_trash: number;
  customers: number;
  sellers: number;
  posts: number;
  posts_trash: number;
  low_stock: number;
  gross_margin_month: number;
  discounts_month: number;
  shipping_income_month: number;
  pending_settlements: number;
  content_views_today: number;
  content_views_month: number;
  content_likes_today: number;
  content_likes_month: number;
  active_authors_day: Array<{
    author_id: string;
    name: string;
    contents_count: number;
  }>;
  active_authors_month: Array<{
    author_id: string;
    name: string;
    contents_count: number;
  }>;
  recent_orders: OrderRow[];
  sales_chart: Array<{ day: string; total: number; orders_count: number }>;
  content_chart: Array<{ day: string; views: number }>;
  top_products_month: Array<{
    product_name: string;
    units: number;
    revenue: number;
  }>;
}

export interface OrderRow {
  id: string;
  number: string;
  customer_name?: string | null;
  email?: string | null;
  mobile?: string | null;
  status: string;
  payment_status: string;
  payment_method: string;
  subtotal: number;
  discount_total: number;
  shipping_total: number;
  grand_total: number;
  items_count?: number;
  shipping_address?: Record<string, string>;
  tracking_code?: string | null;
  admin_note?: string | null;
  created_at: string;
  items?: Array<{
    id: string;
    product_name: string;
    variant_name: string;
    sku?: string | null;
    quantity: number;
    unit_price: number;
    line_total: number;
  }>;
}

export interface CatalogEntity {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  image_path?: string | null;
  logo_path?: string | null;
  parent_id?: string | null;
  position?: number;
  is_active: boolean;
  products_count?: number;
  meta_title?: string | null;
  meta_description?: string | null;
  seo_content_top?: string | null;
  seo_content_bottom?: string | null;
  seo_content?: string | null;
  seo_faq?: Array<{ question: string; answer: string }>;
  filter_schema?: Record<string, unknown> | null;
  landing_layout?: Record<string, unknown> | null;
  seo?: ProductSeoInput | null;
  parent?: { id: string; name: string } | null;
  children?: CatalogEntity[];
}

export interface SellerRow {
  id: string;
  name: string;
  slug: string;
  legal_name?: string | null;
  email?: string | null;
  mobile?: string | null;
  status: string;
  commission_rate: string | number;
  logo_path?: string | null;
  description?: string | null;
  rating_average?: number;
  rating_count?: number;
  satisfaction_rate?: number;
  on_time_delivery_rate?: number;
  successful_orders?: number;
  performance_badge?: string | null;
  offers_count?: number;
  users_count?: number;
  owner_name?: string;
  owner_email?: string;
  owner_mobile?: string;
  owner_password?: string;
}

export interface CouponConditions {
  user_ids?: string[];
  role_ids?: string[];
  customer_group_ids?: string[];
  first_order_only?: boolean;
  product_ids?: string[];
  category_ids?: string[];
  brand_ids?: string[];
  seller_ids?: string[];
  exclude_product_ids?: string[];
  exclude_category_ids?: string[];
  exclude_brand_ids?: string[];
  exclude_seller_ids?: string[];
  required_product_ids?: string[];
  required_product_quantities?: Record<string, number>;
  required_category_ids?: string[];
  discount_product_ids?: string[];
}

export interface CouponRow {
  id: string;
  code: string;
  name: string;
  public_label?: string | null;
  type: "percent" | "fixed" | "fixed_total";
  scope: "cart" | "eligible_items" | "bundle";
  application_mode: "code" | "automatic";
  priority: number;
  is_stackable: boolean;
  show_in_storefront: boolean;
  amount: number;
  minimum_amount: number;
  maximum_amount?: number | null;
  minimum_items: number;
  maximum_discount?: number | null;
  usage_limit?: number | null;
  usage_limit_per_user?: number | null;
  used_count: number;
  starts_at?: string | null;
  expires_at?: string | null;
  is_active: boolean;
  conditions?: CouponConditions | null;
}

export interface CustomerGroupRow {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  is_active: boolean;
  users_count?: number;
  user_ids?: string[];
}

export interface ShippingRow {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  cost: number;
  free_above?: number | null;
  estimated_days_min?: number | null;
  estimated_days_max?: number | null;
  is_active: boolean;
  position: number;
  zone_rules?: ShippingZoneRule[];
  shipping_zones?: Array<ShippingZoneRow & { pivot?: ShippingZoneRule }>;
  delivery_slots?: DeliverySlotRow[];
}

export interface ReviewRow {
  id: string;
  author_name: string;
  rating: number;
  title?: string | null;
  body: string;
  status: string;
  is_verified_purchase: boolean;
  created_at: string;
  product?: { id: string; name: string; slug: string };
}

export const dashboard = async (): Promise<DashboardData> =>
  (await api<{ data: DashboardData }>("/admin/dashboard")).data;
export const orders = (
  params: Record<string, string | number | undefined> = {},
): Promise<Paginated<OrderRow>> => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") query.set(key, String(value));
  });
  return api<Paginated<OrderRow>>(`/admin/orders?${query.toString()}`);
};
export const order = async (id: string): Promise<OrderRow> =>
  (await api<{ data: OrderRow }>(`/admin/orders/${id}`)).data;
export const updateOrder = async (
  id: string,
  changes: Partial<OrderRow>,
): Promise<OrderRow> =>
  (
    await api<{ data: OrderRow }>(`/admin/orders/${id}`, {
      method: "PUT",
      body: JSON.stringify(changes),
    })
  ).data;

export const categories = async (): Promise<CatalogEntity[]> =>
  (await api<{ data: CatalogEntity[] }>("/admin/catalog/categories")).data;
export const category = async (id: string): Promise<CatalogEntity> =>
  (
    await api<{ data: CatalogEntity }>(
      `/admin/catalog/categories/${encodeURIComponent(id)}`,
    )
  ).data;
export const brands = async (): Promise<CatalogEntity[]> =>
  (await api<{ data: CatalogEntity[] }>("/admin/catalog/brands")).data;
export const brand = async (id: string): Promise<CatalogEntity> =>
  (
    await api<{ data: CatalogEntity }>(
      `/admin/catalog/brands/${encodeURIComponent(id)}`,
    )
  ).data;
export const createCategory = async (
  input: Partial<CatalogEntity>,
): Promise<CatalogEntity> =>
  (
    await api<{ data: CatalogEntity }>("/admin/catalog/categories", {
      method: "POST",
      body: JSON.stringify(input),
    })
  ).data;
export const updateCategory = async (
  id: string,
  input: Partial<CatalogEntity>,
): Promise<CatalogEntity> =>
  (
    await api<{ data: CatalogEntity }>(`/admin/catalog/categories/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    })
  ).data;
export const deleteCategory = (id: string): Promise<void> =>
  api(`/admin/catalog/categories/${id}`, { method: "DELETE" });
export const createBrand = async (
  input: Partial<CatalogEntity>,
): Promise<CatalogEntity> =>
  (
    await api<{ data: CatalogEntity }>("/admin/catalog/brands", {
      method: "POST",
      body: JSON.stringify(input),
    })
  ).data;
export const updateBrand = async (
  id: string,
  input: Partial<CatalogEntity>,
): Promise<CatalogEntity> =>
  (
    await api<{ data: CatalogEntity }>(`/admin/catalog/brands/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    })
  ).data;
export const deleteBrand = (id: string): Promise<void> =>
  api(`/admin/catalog/brands/${id}`, { method: "DELETE" });

export const sellers = (q = ""): Promise<Paginated<SellerRow>> =>
  api<Paginated<SellerRow>>(`/admin/sellers?q=${encodeURIComponent(q)}`);
export const createSeller = async (
  input: Partial<SellerRow>,
): Promise<SellerRow> =>
  (
    await api<{ data: SellerRow }>("/admin/sellers", {
      method: "POST",
      body: JSON.stringify(input),
    })
  ).data;
export const updateSeller = async (
  id: string,
  input: Partial<SellerRow>,
): Promise<SellerRow> =>
  (
    await api<{ data: SellerRow }>(`/admin/sellers/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    })
  ).data;
export const deleteSeller = (id: string): Promise<void> =>
  api(`/admin/sellers/${id}`, { method: "DELETE" });

export const coupons = (): Promise<Paginated<CouponRow>> =>
  api<Paginated<CouponRow>>("/admin/coupons");
export const createCoupon = async (
  input: Partial<CouponRow>,
): Promise<CouponRow> =>
  (
    await api<{ data: CouponRow }>("/admin/coupons", {
      method: "POST",
      body: JSON.stringify(input),
    })
  ).data;
export const updateCoupon = async (
  id: string,
  input: Partial<CouponRow>,
): Promise<CouponRow> =>
  (
    await api<{ data: CouponRow }>(`/admin/coupons/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    })
  ).data;
export const deleteCoupon = (id: string): Promise<void> =>
  api(`/admin/coupons/${id}`, { method: "DELETE" });
export const customerGroups = async (): Promise<CustomerGroupRow[]> =>
  (await api<{ data: CustomerGroupRow[] }>("/admin/customer-groups")).data;
export const createCustomerGroup = async (
  input: Partial<CustomerGroupRow>,
): Promise<CustomerGroupRow> =>
  (
    await api<{ data: CustomerGroupRow }>("/admin/customer-groups", {
      method: "POST",
      body: JSON.stringify(input),
    })
  ).data;
export const updateCustomerGroup = async (
  id: string,
  input: Partial<CustomerGroupRow>,
): Promise<CustomerGroupRow> =>
  (
    await api<{ data: CustomerGroupRow }>(
      `/admin/customer-groups/${encodeURIComponent(id)}`,
      { method: "PUT", body: JSON.stringify(input) },
    )
  ).data;
export const deleteCustomerGroup = (id: string): Promise<void> =>
  api(`/admin/customer-groups/${encodeURIComponent(id)}`, { method: "DELETE" });

export const shippingMethods = async (): Promise<ShippingRow[]> =>
  (await api<{ data: ShippingRow[] }>("/admin/shipping-methods")).data;
export const createShippingMethod = async (
  input: Partial<ShippingRow>,
): Promise<ShippingRow> =>
  (
    await api<{ data: ShippingRow }>("/admin/shipping-methods", {
      method: "POST",
      body: JSON.stringify(input),
    })
  ).data;
export const updateShippingMethod = async (
  id: string,
  input: Partial<ShippingRow>,
): Promise<ShippingRow> =>
  (
    await api<{ data: ShippingRow }>(`/admin/shipping-methods/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    })
  ).data;
export const deleteShippingMethod = (id: string): Promise<void> =>
  api(`/admin/shipping-methods/${id}`, { method: "DELETE" });

export interface ShippingZoneRow {
  id: string;
  name: string;
  provinces?: string[];
  cities?: string[];
  postal_prefixes?: string[];
  is_active: boolean;
  position: number;
}
export interface ShippingZoneRule {
  zone_id?: string;
  shipping_zone_id?: string;
  cost?: number | null;
  free_above?: number | null;
  estimated_days_min?: number | null;
  estimated_days_max?: number | null;
  same_day?: boolean;
  cutoff_time?: string | null;
  is_active?: boolean;
}
export interface DeliverySlotRow {
  id: string;
  shipping_method_id: string;
  shipping_zone_id?: string | null;
  label: string;
  weekdays?: number[];
  starts_at: string;
  ends_at: string;
  capacity?: number | null;
  extra_cost: number;
  lead_time_minutes: number;
  is_active: boolean;
  position: number;
  shipping_method?: { id: string; name: string } | null;
  zone?: { id: string; name: string } | null;
}
export const shippingZones = async (): Promise<ShippingZoneRow[]> =>
  (await api<{ data: ShippingZoneRow[] }>("/admin/shipping-zones")).data;
export const createShippingZone = async (
  input: Partial<ShippingZoneRow>,
): Promise<ShippingZoneRow> =>
  (
    await api<{ data: ShippingZoneRow }>("/admin/shipping-zones", {
      method: "POST",
      body: JSON.stringify(input),
    })
  ).data;
export const updateShippingZone = async (
  id: string,
  input: Partial<ShippingZoneRow>,
): Promise<ShippingZoneRow> =>
  (
    await api<{ data: ShippingZoneRow }>(`/admin/shipping-zones/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    })
  ).data;
export const deleteShippingZone = (id: string): Promise<void> =>
  api(`/admin/shipping-zones/${id}`, { method: "DELETE" });
export const deliverySlots = async (): Promise<DeliverySlotRow[]> =>
  (await api<{ data: DeliverySlotRow[] }>("/admin/delivery-slots")).data;
export const createDeliverySlot = async (
  input: Partial<DeliverySlotRow>,
): Promise<DeliverySlotRow> =>
  (
    await api<{ data: DeliverySlotRow }>("/admin/delivery-slots", {
      method: "POST",
      body: JSON.stringify(input),
    })
  ).data;
export const updateDeliverySlot = async (
  id: string,
  input: Partial<DeliverySlotRow>,
): Promise<DeliverySlotRow> =>
  (
    await api<{ data: DeliverySlotRow }>(`/admin/delivery-slots/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    })
  ).data;
export const deleteDeliverySlot = (id: string): Promise<void> =>
  api(`/admin/delivery-slots/${id}`, { method: "DELETE" });

export const warranties = async (): Promise<WarrantyRow[]> =>
  (await api<{ data: WarrantyRow[] }>("/admin/warranties")).data;
export const createWarranty = async (
  input: Partial<WarrantyRow>,
): Promise<WarrantyRow> =>
  (
    await api<{ data: WarrantyRow }>("/admin/warranties", {
      method: "POST",
      body: JSON.stringify(input),
    })
  ).data;
export const updateWarranty = async (
  id: string,
  input: Partial<WarrantyRow>,
): Promise<WarrantyRow> =>
  (
    await api<{ data: WarrantyRow }>(`/admin/warranties/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    })
  ).data;
export const deleteWarranty = (id: string): Promise<void> =>
  api(`/admin/warranties/${id}`, { method: "DELETE" });

export interface WalletAccountRow {
  id: string;
  balance: number;
  blocked_balance: number;
  status: "active" | "locked";
}
export interface WalletTransactionRow {
  id: string;
  direction: "credit" | "debit";
  type: string;
  amount: number;
  balance_after: number;
  reference?: string | null;
  description?: string | null;
  created_at: string;
}
export const customerWallet = async (
  customerId: string,
): Promise<{
  account: WalletAccountRow;
  transactions: Paginated<WalletTransactionRow>;
}> =>
  (
    await api<{
      data: {
        account: WalletAccountRow;
        transactions: Paginated<WalletTransactionRow>;
      };
    }>(`/admin/customers/${customerId}/wallet`)
  ).data;
export const walletTransaction = async (
  customerId: string,
  input: {
    direction: "credit" | "debit";
    amount: number;
    type: string;
    description?: string;
    reference?: string;
  },
): Promise<WalletTransactionRow> =>
  (
    await api<{ data: WalletTransactionRow }>(
      `/admin/customers/${customerId}/wallet/transactions`,
      { method: "POST", body: JSON.stringify(input) },
    )
  ).data;
export const updateWalletStatus = async (
  customerId: string,
  status: "active" | "locked",
): Promise<WalletAccountRow> =>
  (
    await api<{ data: WalletAccountRow }>(
      `/admin/customers/${customerId}/wallet/status`,
      { method: "PUT", body: JSON.stringify({ status }) },
    )
  ).data;

export const productReviews = (status = ""): Promise<Paginated<ReviewRow>> =>
  api<Paginated<ReviewRow>>(
    `/admin/product-reviews?status=${encodeURIComponent(status)}`,
  );
export const updateProductReview = async (
  id: string,
  status: string,
): Promise<ReviewRow> =>
  (
    await api<{ data: ReviewRow }>(`/admin/product-reviews/${id}`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    })
  ).data;
export const deleteProductReview = (id: string): Promise<void> =>
  api(`/admin/product-reviews/${id}`, { method: "DELETE" });

export interface CustomerRow {
  id: string;
  name: string;
  email?: string | null;
  mobile?: string | null;
  is_active: boolean;
  orders_count: number;
  total_spent: number;
  created_at?: string | null;
}

export const customers = (
  params: Record<string, string | number | undefined> = {},
): Promise<Paginated<CustomerRow>> => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") query.set(key, String(value));
  });
  return api<Paginated<CustomerRow>>(`/admin/customers?${query.toString()}`);
};

export const updateCustomer = async (
  id: string,
  input: Partial<CustomerRow>,
): Promise<CustomerRow> =>
  (
    await api<{ data: CustomerRow }>(
      `/admin/customers/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify(input),
      },
    )
  ).data;

export interface MediaRow {
  id: string;
  url: string;
  file_name: string;
  mime_type: string;
  size: number;
  width?: number | null;
  height?: number | null;
  title?: string | null;
  alt_text?: string | null;
  caption?: string | null;
  description?: string | null;
  credit?: string | null;
  license?: string | null;
  focal_x?: number | null;
  focal_y?: number | null;
  created_at?: string | null;
}

const MEDIA_BASE = APP_MODE === "seller" ? "/seller/media" : "/admin/media";
export const mediaLibrary = (page = 1): Promise<Paginated<MediaRow>> =>
  api<Paginated<MediaRow>>(`${MEDIA_BASE}?page=${page}`);

export async function uploadMedia(
  file: File,
  metadata: { title?: string; alt_text?: string; caption?: string } = {},
): Promise<MediaRow> {
  const form = new FormData();
  form.append("file", file);
  Object.entries(metadata).forEach(([key, value]) => {
    if (value) form.append(key, value);
  });

  const response = await fetch(`${API_BASE_URL}${MEDIA_BASE}`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "X-App-Name": APP_NAME,
      "X-App-Platform": "web",
      "X-App-Version": APP_VERSION,
      ...(getAccessToken()
        ? { Authorization: `Bearer ${getAccessToken()}` }
        : {}),
    },
    body: form,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(payload?.message ?? "آپلود فایل انجام نشد.");
  return payload.data as MediaRow;
}

export const updateMedia = async (
  id: string,
  input: Partial<MediaRow>,
): Promise<MediaRow> =>
  (
    await api<{ data: MediaRow }>(`${MEDIA_BASE}/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(input),
    })
  ).data;

export const deleteMedia = (id: string): Promise<void> =>
  api(`${MEDIA_BASE}/${encodeURIComponent(id)}`, { method: "DELETE" });

export interface TaxonomyTermRow {
  id: string;
  content_count?: number;
  parent_id?: string | null;
  term: { id: string; name: string; slug: string; description?: string | null };
  parent?: { id: string; term?: { name: string } } | null;
}

export interface TaxonomyRow {
  id: string;
  key: string;
  name: string;
  singular_label: string;
  plural_label: string;
  is_hierarchical: boolean;
  terms: TaxonomyTermRow[];
}

export const taxonomies = async (): Promise<TaxonomyRow[]> =>
  (await api<{ data: TaxonomyRow[] }>("/admin/taxonomies")).data;
export const createTaxonomyTerm = async (
  taxonomyId: string,
  input: {
    name: string;
    slug?: string;
    description?: string;
    parent_id?: string | null;
  },
): Promise<TaxonomyTermRow> =>
  (
    await api<{ data: TaxonomyTermRow }>(
      `/admin/taxonomies/${taxonomyId}/terms`,
      { method: "POST", body: JSON.stringify(input) },
    )
  ).data;
export const updateTaxonomyTerm = async (
  id: string,
  input: {
    name: string;
    slug?: string;
    description?: string;
    parent_id?: string | null;
  },
): Promise<TaxonomyTermRow> =>
  (
    await api<{ data: TaxonomyTermRow }>(`/admin/terms/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    })
  ).data;
export const deleteTaxonomyTerm = (id: string): Promise<void> =>
  api(`/admin/terms/${id}`, { method: "DELETE" });

export interface AppVersionRow {
  id: string;
  app_name: string;
  platform: string;
  latest_version: string;
  minimum_version: string;
  force_update: boolean;
  maintenance: boolean;
  store_url?: string | null;
  message?: string | null;
}

export const appVersions = async (): Promise<AppVersionRow[]> =>
  (await api<{ data: AppVersionRow[] }>("/admin/app-versions")).data;
export const updateAppVersion = async (
  id: string,
  input: Partial<AppVersionRow>,
): Promise<AppVersionRow> =>
  (
    await api<{ data: AppVersionRow }>(`/admin/app-versions/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    })
  ).data;

export interface SellerOfferRow {
  id: string;
  revision?: string;
  reserved_stock?: number;
  seller_sku?: string | null;
  price: number;
  compare_at_price?: number | null;
  warranty?: string | null;
  status: "active" | "inactive" | "out_of_stock";
  stock: number;
  low_stock_threshold: number;
  seller?: {
    id: string;
    name: string;
    logo_path?: string | null;
    rating_average?: number;
    rating_count?: number;
    satisfaction_rate?: number;
    on_time_delivery_rate?: number;
    successful_orders?: number;
    performance_badge?: string | null;
  } | null;
  product: {
    id?: string | null;
    name?: string | null;
    slug?: string | null;
    thumbnail_path?: string | null;
    status?: string | null;
    brand?: string | null;
    category?: string | null;
  };
  variant: {
    id?: string | null;
    name?: string | null;
    sku?: string | null;
    attributes?: Record<string, unknown> | null;
  };
}

export interface SellerOrderRow {
  id: string;
  number: string;
  customer_name?: string | null;
  mobile?: string | null;
  status: string;
  payment_status: string;
  shipping_address?: Record<string, string> | null;
  tracking_code?: string | null;
  created_at: string;
  seller_total: number;
  items_count: number;
  items: Array<{
    id: string;
    product_name: string;
    variant_name: string;
    sku?: string | null;
    quantity: number;
    unit_price: number;
    line_total: number;
  }>;
}

export interface SellerDashboardData {
  seller: {
    id: string;
    name: string;
    slug: string;
    status: string;
    commission_rate: number | string;
    logo_path?: string | null;
    rating_average?: number;
    rating_count?: number;
    satisfaction_rate?: number;
    on_time_delivery_rate?: number;
    successful_orders?: number;
    performance_badge?: string | null;
  };
  sales_total: number;
  sales_today: number;
  orders_count: number;
  pending_orders: number;
  offers_count: number;
  active_offers: number;
  low_stock_count: number;
  open_returns?: number;
  pending_settlements?: number;
  pending_settlement_amount?: number;
  sales_month?: number;
  commission_month?: number;
  net_sales_month?: number;
  sales_chart?: Array<{ day: string; sales: number; orders_count: number }>;
  recent_orders: SellerOrderRow[];
  low_stock: SellerOfferRow[];
}

export const sellerDashboard = async (): Promise<SellerDashboardData> =>
  (await api<{ data: SellerDashboardData }>("/seller/dashboard")).data;

export const sellerOffers = (
  params: Record<string, string | number | undefined> = {},
): Promise<Paginated<SellerOfferRow>> => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") query.set(key, String(value));
  });
  return api<Paginated<SellerOfferRow>>(`/seller/offers?${query.toString()}`);
};

export const updateSellerOffer = async (
  id: string,
  input: Partial<
    Pick<
      SellerOfferRow,
      | "price"
      | "compare_at_price"
      | "warranty"
      | "status"
      | "stock"
      | "low_stock_threshold"
    >
  > & { expected_revision?: string },
): Promise<SellerOfferRow> =>
  (
    await api<{ data: SellerOfferRow }>(
      `/seller/offers/${encodeURIComponent(id)}`,
      { method: "PUT", body: JSON.stringify(input) },
    )
  ).data;

export interface SellerCatalogProduct {
  id: string;
  name: string;
  sku?: string | null;
  thumbnail_path?: string | null;
  brand?: string | null;
  category?: string | null;
  variants: Array<{
    id: string;
    name: string;
    sku: string;
    attributes?: Record<string, string>;
    already_offered?: boolean;
  }>;
}
export const sellerOptions = async (): Promise<CatalogOptions> =>
  api<CatalogOptions>("/seller/options");
export const sellerCatalog = async (q = ""): Promise<SellerCatalogProduct[]> =>
  (
    await api<{ data: SellerCatalogProduct[] }>(
      `/seller/catalog?q=${encodeURIComponent(q)}`,
    )
  ).data;
export const createSellerOffer = async (input: {
  variant_id: string;
  seller_sku?: string | null;
  price: number;
  compare_at_price?: number | null;
  warranty?: string | null;
  lead_time_days?: number;
  stock: number;
  low_stock_threshold?: number;
}): Promise<SellerOfferRow> =>
  (
    await api<{ data: SellerOfferRow }>("/seller/offers", {
      method: "POST",
      body: JSON.stringify(input),
    })
  ).data;
export interface SellerProductRequestRow {
  id: string;
  name: string;
  sku?: string | null;
  status: string;
  admin_note?: string | null;
  thumbnail_path?: string | null;
  attributes?: Record<string, unknown>;
  variants?: Array<Record<string, unknown>>;
  created_at?: string;
  category?: { id: string; name: string } | null;
  brand?: { id: string; name: string } | null;
  approved_product?: { id: string; name: string; slug: string } | null;
  seller?: {
    id: string;
    name: string;
    logo_path?: string | null;
    satisfaction_rate?: number;
    rating_average?: number;
    rating_count?: number;
  } | null;
}
export const sellerProductRequests = async (): Promise<
  SellerProductRequestRow[]
> =>
  (await api<{ data: SellerProductRequestRow[] }>("/seller/product-requests"))
    .data;
export const createSellerProductRequest = async (
  input: Record<string, unknown>,
): Promise<SellerProductRequestRow> =>
  (
    await api<{ data: SellerProductRequestRow }>("/seller/product-requests", {
      method: "POST",
      body: JSON.stringify(input),
    })
  ).data;
export interface SellerShipmentRow extends SellerOrderRow {
  shipment?: {
    id: string;
    status: string;
    carrier_name?: string | null;
    tracking_code?: string | null;
    note?: string | null;
    shipped_at?: string | null;
    delivered_at?: string | null;
  } | null;
}
export const sellerShipments = async (
  orderId?: string,
): Promise<SellerShipmentRow[]> =>
  (
    await api<{ data: SellerShipmentRow[] }>(
      "/seller/shipments" +
        (orderId ? `?order=${encodeURIComponent(orderId)}` : ""),
    )
  ).data;
export const updateSellerShipment = async (
  orderId: string,
  input: Record<string, unknown>,
): Promise<Record<string, unknown>> =>
  (
    await api<{ data: Record<string, unknown> }>(
      `/seller/shipments/${encodeURIComponent(orderId)}`,
      { method: "PUT", body: JSON.stringify(input) },
    )
  ).data;

export const adminSellerProductRequests = async (
  params: Record<string, string | undefined> = {},
): Promise<Paginated<SellerProductRequestRow>> => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v) q.set(k, v);
  });
  return api<Paginated<SellerProductRequestRow>>(
    `/admin/seller-product-requests?${q.toString()}`,
  );
};
export const reviewSellerProductRequest = async (
  id: string,
  action: "approve" | "reject",
  admin_note?: string,
): Promise<SellerProductRequestRow> =>
  (
    await api<{ data: SellerProductRequestRow }>(
      `/admin/seller-product-requests/${encodeURIComponent(id)}/review`,
      { method: "PATCH", body: JSON.stringify({ action, admin_note }) },
    )
  ).data;

export const sellerOrders = (
  params: Record<string, string | number | undefined> = {},
): Promise<Paginated<SellerOrderRow>> => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") query.set(key, String(value));
  });
  return api<Paginated<SellerOrderRow>>(`/seller/orders?${query.toString()}`);
};

export interface SellerSettlementRow {
  id: string;
  reference: string;
  seller_id?: string;
  seller?: {
    id: string;
    name: string;
    slug?: string;
    commission_rate?: number | string;
  };
  period_from?: string | null;
  period_to?: string | null;
  gross_amount: number;
  commission_amount: number;
  adjustment_amount: number;
  net_amount: number;
  status: string;
  due_at?: string | null;
  paid_at?: string | null;
  note?: string | null;
  created_at?: string | null;
}
export interface SellerFinanceData {
  gross_sales: number;
  commission_rate: number;
  commission_total: number;
  net_sales: number;
  available_balance: number;
  paid_settlements: number;
  scheduled_settlements?: number;
  pending_balance: number;
  settlements: SellerSettlementRow[];
}
export const sellerFinance = async (): Promise<SellerFinanceData> =>
  (await api<{ data: SellerFinanceData }>("/seller/finance")).data;
export interface AdminSettlementPreview {
  seller_id: string;
  seller_name: string;
  commission_rate: number;
  completed_gross: number;
  reserved_gross: number;
  available_gross: number;
  estimated_commission: number;
  available_net: number;
}
export const adminSellerSettlements = (
  params: Record<string, string | undefined> = {},
): Promise<Paginated<SellerSettlementRow>> => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v) q.set(k, v);
  });
  return api<Paginated<SellerSettlementRow>>(
    `/admin/seller-settlements?${q.toString()}`,
  );
};
export const sellerSettlementPreview = async (
  sellerId: string,
): Promise<AdminSettlementPreview> =>
  (
    await api<{ data: AdminSettlementPreview }>(
      `/admin/seller-settlements/preview/${encodeURIComponent(sellerId)}`,
    )
  ).data;
export const createSellerSettlement = async (input: {
  seller_id: string;
  gross_amount: number;
  adjustment_amount?: number;
  period_from?: string | null;
  period_to?: string | null;
  due_at?: string | null;
  note?: string | null;
}): Promise<SellerSettlementRow> =>
  (
    await api<{ data: SellerSettlementRow }>("/admin/seller-settlements", {
      method: "POST",
      body: JSON.stringify(input),
    })
  ).data;
export const updateAdminSellerSettlement = async (
  id: string,
  input: {
    status: "approved" | "paid" | "cancelled";
    due_at?: string | null;
    note?: string | null;
  },
): Promise<SellerSettlementRow> =>
  (
    await api<{ data: SellerSettlementRow }>(
      `/admin/seller-settlements/${encodeURIComponent(id)}`,
      { method: "PUT", body: JSON.stringify(input) },
    )
  ).data;

export interface SellerReturnRow {
  id: string;
  reason: string;
  description?: string | null;
  status: string;
  seller_note?: string | null;
  admin_note?: string | null;
  resolved_at?: string | null;
  created_at?: string | null;
  order?: {
    id: string;
    number: string;
    status: string;
    created_at?: string | null;
  };
  order_item?: {
    id: string;
    product_name: string;
    variant_name: string;
    quantity: number;
    line_total: number;
  };
  user?: { id: string; name: string; mobile?: string | null };
}
export const sellerReturns = (
  status = "",
): Promise<Paginated<SellerReturnRow>> =>
  api<Paginated<SellerReturnRow>>(
    `/seller/returns${status ? `?status=${encodeURIComponent(status)}` : ""}`,
  );
export const updateSellerReturn = async (
  id: string,
  input: { status: string; seller_note?: string | null },
): Promise<SellerReturnRow> =>
  (
    await api<{ data: SellerReturnRow }>(
      `/seller/returns/${encodeURIComponent(id)}`,
      { method: "PUT", body: JSON.stringify(input) },
    )
  ).data;

export interface ProductQuestionRow {
  id: string;
  author_name: string;
  author_email?: string | null;
  body: string;
  status: "pending" | "approved" | "rejected" | "spam" | string;
  is_answered: boolean;
  created_at?: string | null;
  product?: { id: string; name: string; slug: string } | null;
  answers?: Array<{
    id: string;
    author_name: string;
    body: string;
    is_official: boolean;
  }>;
}

export const productQuestions = (
  status = "",
): Promise<Paginated<ProductQuestionRow>> =>
  api<Paginated<ProductQuestionRow>>(
    `/admin/product-questions${status ? `?status=${encodeURIComponent(status)}` : ""}`,
  );
export const updateProductQuestion = (
  id: string,
  status: string,
): Promise<{ message: string }> =>
  api(`/admin/product-questions/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
export const answerProductQuestion = (
  id: string,
  body: string,
): Promise<{ message: string }> =>
  api(`/admin/product-questions/${encodeURIComponent(id)}/answers`, {
    method: "POST",
    body: JSON.stringify({ body }),
  });

export interface BusinessReport {
  period_days: number;
  sales: number;
  sales_growth_percent?: number | null;
  orders: number;
  all_orders: number;
  payment_success_rate: number;
  average_order_value: number;
  unique_customers: number;
  units_sold: number;
  discounts: number;
  shipping_income: number;
  wallet_usage: number;
  warranty_revenue: number;
  cancelled_amount: number;
  refunded_amount: number;
  refunds_or_cancelled: number;
  tracked_product_revenue: number;
  tracked_cost: number;
  estimated_gross_margin: number;
  cost_coverage_percent: number;
  inventory_value: number;
  inventory_cost_value: number;
  inventory_potential_margin: number;
  low_stock: number;
  out_of_stock_offers: number;
  auto_pricing_products: number;
  pending_settlement_amount: number;
  paid_settlement_amount: number;
  return_requests: number;
  daily: Array<{ day: string; orders_count: number; sales: number }>;
  top_products: Array<{
    product_name: string;
    sku?: string | null;
    units: number;
    revenue: number;
  }>;
  top_sellers: Array<{
    seller_id: string;
    seller_name: string;
    units: number;
    revenue: number;
  }>;
  payment_methods: Array<{ method: string; count: number; amount: number }>;
  order_statuses: Array<{ status: string; count: number; amount: number }>;
  settlement_statuses: Array<{ status: string; count: number; amount: number }>;
}

export async function businessReport(days = 30): Promise<BusinessReport> {
  return (
    await api<{ data: BusinessReport }>(
      `/admin/reports/business-intelligence?days=${days}`,
    )
  ).data;
}

export interface AccountingAccountRow {
  id: string;
  code: string;
  name: string;
  type: "asset" | "liability" | "equity" | "revenue" | "expense" | string;
  normal_balance: "debit" | "credit";
  system_key?: string | null;
  is_active: boolean;
}
export interface AccountingJournalLineRow {
  id?: string;
  account_id: string;
  description?: string | null;
  debit: number;
  credit: number;
  account?: AccountingAccountRow;
}
export interface AccountingJournalEntryRow {
  id: string;
  entry_no: string;
  entry_date: string;
  description: string;
  reference?: string | null;
  source_type?: string | null;
  source_id?: string | null;
  status: string;
  posted_at?: string | null;
  creator?: { id: string; name: string } | null;
  lines: AccountingJournalLineRow[];
}
export interface AccountingSummary {
  from?: string | null;
  to?: string | null;
  total_debit: number;
  total_credit: number;
  is_balanced: boolean;
  entries_count: number;
  trial_balance: Array<{
    id: string;
    code: string;
    name: string;
    type: string;
    debit: number;
    credit: number;
    balance: number;
  }>;
  profit_loss: { revenue: number; expense: number; net_profit: number };
  balance_sheet: {
    assets: number;
    liabilities: number;
    equity: number;
    current_result: number;
  };
}
export async function accountingAccounts(): Promise<AccountingAccountRow[]> {
  return (
    await api<{ data: AccountingAccountRow[] }>("/admin/accounting/accounts")
  ).data;
}
export async function accountingJournals(
  params: Record<string, string | number | undefined> = {},
): Promise<Paginated<AccountingJournalEntryRow>> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== "") q.set(k, String(v));
  });
  return api<Paginated<AccountingJournalEntryRow>>(
    `/admin/accounting/journals?${q}`,
  );
}
export async function accountingSummary(
  params: { from?: string; to?: string } = {},
): Promise<AccountingSummary> {
  const q = new URLSearchParams();
  if (params.from) q.set("from", params.from);
  if (params.to) q.set("to", params.to);
  return (
    await api<{ data: AccountingSummary }>(`/admin/accounting/summary?${q}`)
  ).data;
}
export async function createAccountingJournal(input: {
  entry_date: string;
  description: string;
  reference?: string;
  lines: Array<{
    account_id: string;
    description?: string;
    debit: number;
    credit: number;
  }>;
}): Promise<AccountingJournalEntryRow> {
  return (
    await api<{ data: AccountingJournalEntryRow }>(
      "/admin/accounting/journals",
      { method: "POST", body: JSON.stringify(input) },
    )
  ).data;
}
export async function syncAccounting(
  limit = 1000,
): Promise<{ created: number; skipped: number }> {
  return (
    await api<{ data: { created: number; skipped: number } }>(
      "/admin/accounting/sync",
      { method: "POST", body: JSON.stringify({ limit }) },
    )
  ).data;
}

export interface BulkEditRow {
  id: string;
  expected_revision: string;
  changes: Record<string, unknown>;
}
export interface BulkError {
  id: string;
  message: string;
  code?: string;
  fields?: Record<string, string[]>;
}
export interface BulkSaveResult {
  batch_id: string;
  updated: number;
  failed: number;
  saved_ids: string[];
  errors: BulkError[];
}
export interface BulkPreview {
  rows: Array<{
    id: string;
    name: string;
    fields: Array<{ field: string; before: unknown; after: unknown }>;
  }>;
  valid: number;
  failed: number;
  errors: BulkError[];
}
export interface BulkBatch {
  id: string;
  status: string;
  created_at: string;
  updated: number;
  failed: number;
  can_undo: boolean;
}
export async function advancedBulkUpdate(
  rows: BulkEditRow[],
  requestKey: string,
): Promise<BulkSaveResult> {
  return (
    await api<{ data: BulkSaveResult }>("/admin/products/advanced-bulk", {
      method: "POST",
      body: JSON.stringify({ rows, request_key: requestKey }),
    })
  ).data;
}
export async function previewBulkUpdate(
  rows: BulkEditRow[],
): Promise<BulkPreview> {
  return (
    await api<{ data: BulkPreview }>("/admin/products/advanced-bulk/preview", {
      method: "POST",
      body: JSON.stringify({ rows }),
    })
  ).data;
}
export async function bulkEditHistory(): Promise<BulkBatch[]> {
  return (
    await api<{ data: BulkBatch[] }>("/admin/products/advanced-bulk/history")
  ).data;
}
export async function undoBulkEdit(
  id: string,
): Promise<{ updated: number; failed: number; errors: BulkError[] }> {
  return (
    await api<{
      data: { updated: number; failed: number; errors: BulkError[] };
    }>(`/admin/products/advanced-bulk/${encodeURIComponent(id)}/undo`, {
      method: "POST",
    })
  ).data;
}

export interface WarehouseRow {
  id: string;
  name: string;
  code: string;
  seller_id?: string | null;
  address?: Record<string, unknown> | null;
  is_active: boolean;
  inventories_count?: number;
  seller?: { id: string; name: string } | null;
}
export interface InventoryRow {
  id: string;
  quantity: number;
  reserved_quantity: number;
  low_stock_threshold: number;
  warehouse: { id: string; name: string; code: string };
  offer: {
    id: string;
    price: number;
    status: string;
    seller?: { id: string; name: string } | null;
    variant?: {
      id: string;
      name: string;
      sku: string;
      product?: {
        id: string;
        name: string;
        sku?: string | null;
        thumbnail_path?: string | null;
      } | null;
    } | null;
  };
}
export interface InventoryMovementRow {
  id: string;
  type: string;
  quantity_delta: number;
  quantity_after: number;
  reason?: string | null;
  reference?: string | null;
  created_at: string;
  warehouse?: { id: string; name: string; code: string };
  offer?: {
    variant?: {
      name: string;
      sku: string;
      product?: { name: string; sku?: string | null } | null;
    } | null;
  };
  actor?: { id: string; name: string } | null;
}

export async function warehouses(
  params: Record<string, string | number | undefined> = {},
): Promise<Paginated<WarehouseRow>> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== "") q.set(k, String(v));
  });
  return api<Paginated<WarehouseRow>>(`/admin/operations/warehouses?${q}`);
}
export async function createWarehouse(
  input: Partial<WarehouseRow>,
): Promise<WarehouseRow> {
  return (
    await api<{ data: WarehouseRow }>("/admin/operations/warehouses", {
      method: "POST",
      body: JSON.stringify(input),
    })
  ).data;
}
export async function updateWarehouse(
  id: string,
  input: Partial<WarehouseRow>,
): Promise<WarehouseRow> {
  return (
    await api<{ data: WarehouseRow }>(
      `/admin/operations/warehouses/${encodeURIComponent(id)}`,
      { method: "PUT", body: JSON.stringify(input) },
    )
  ).data;
}
export async function deleteWarehouse(id: string): Promise<void> {
  return api(`/admin/operations/warehouses/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
export async function inventories(
  params: Record<string, string | number | boolean | undefined> = {},
): Promise<Paginated<InventoryRow>> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== "") q.set(k, String(v));
  });
  return api<Paginated<InventoryRow>>(`/admin/operations/inventories?${q}`);
}
export async function adjustInventory(
  id: string,
  quantity: number,
  reason?: string,
): Promise<InventoryRow> {
  return (
    await api<{ data: InventoryRow }>(
      `/admin/operations/inventories/${encodeURIComponent(id)}`,
      { method: "PUT", body: JSON.stringify({ quantity, reason }) },
    )
  ).data;
}
export async function inventoryMovements(
  params: Record<string, string | number | undefined> = {},
): Promise<Paginated<InventoryMovementRow>> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== "") q.set(k, String(v));
  });
  return api<Paginated<InventoryMovementRow>>(
    `/admin/operations/inventory-movements?${q}`,
  );
}
export async function operationSellers(): Promise<
  Array<{ id: string; name: string }>
> {
  return (
    await api<{ data: Array<{ id: string; name: string }> }>(
      "/admin/operations/sellers",
    )
  ).data;
}

export interface DatabaseBackupRow {
  id: string;
  name: string;
  path?: string | null;
  size_bytes: number;
  status: string;
  checksum?: string | null;
  error_message?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  created_at: string;
}
export async function backups(): Promise<DatabaseBackupRow[]> {
  return (await api<{ data: DatabaseBackupRow[] }>("/admin/backups")).data;
}
export async function createBackup(): Promise<DatabaseBackupRow> {
  return (
    await api<{ data: DatabaseBackupRow }>("/admin/backups", { method: "POST" })
  ).data;
}
export async function deleteBackup(id: string): Promise<void> {
  return api(`/admin/backups/${encodeURIComponent(id)}`, { method: "DELETE" });
}
export async function downloadBackup(id: string, name: string): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/admin/backups/${encodeURIComponent(id)}/download`,
    {
      headers: {
        Accept: "application/octet-stream",
        "X-App-Name": APP_NAME,
        "X-App-Platform": "web",
        "X-App-Version": APP_VERSION,
        ...(getAccessToken()
          ? { Authorization: `Bearer ${getAccessToken()}` }
          : {}),
      },
      cache: "no-store",
    },
  );
  if (!response.ok) throw new Error("دریافت فایل بکاپ انجام نشد.");
  const url = URL.createObjectURL(await response.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export interface AutoPricingRuleRow {
  id: string;
  category_id?: string | null;
  name: string;
  category_key: string;
  buy_sources?: string[];
  sell_sources?: string[];
  competition_percentage: number | string;
  profit_multiplier: number | string;
  profit_ranges?: Array<{
    min: number;
    max: number;
    profit: number;
    type: "fixed" | "percent";
  }>;
  stock_quantity: number;
  interval_minutes: number;
  disable_when_unpriced: boolean;
  is_active: boolean;
  last_run_at?: string | null;
  next_run_at?: string | null;
  category?: { id: string; name: string; slug: string } | null;
}
export async function autoPricingRules(): Promise<AutoPricingRuleRow[]> {
  return (
    await api<{ data: AutoPricingRuleRow[] }>("/admin/auto-pricing/rules")
  ).data;
}
export async function createAutoPricingRule(
  input: Partial<AutoPricingRuleRow>,
): Promise<AutoPricingRuleRow> {
  return (
    await api<{ data: AutoPricingRuleRow }>("/admin/auto-pricing/rules", {
      method: "POST",
      body: JSON.stringify(input),
    })
  ).data;
}
export async function updateAutoPricingRule(
  id: string,
  input: Partial<AutoPricingRuleRow>,
): Promise<AutoPricingRuleRow> {
  return (
    await api<{ data: AutoPricingRuleRow }>(
      `/admin/auto-pricing/rules/${encodeURIComponent(id)}`,
      { method: "PUT", body: JSON.stringify(input) },
    )
  ).data;
}
export async function deleteAutoPricingRule(id: string): Promise<void> {
  return api(`/admin/auto-pricing/rules/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
export async function runAutoPricingRule(
  id: string,
  productIds?: string[],
): Promise<{
  updated: number;
  failed: number;
  skipped: number;
  errors: Array<{ product_id: string; message: string }>;
}> {
  return (
    await api<{
      data: {
        updated: number;
        failed: number;
        skipped: number;
        errors: Array<{ product_id: string; message: string }>;
      };
    }>(`/admin/auto-pricing/rules/${encodeURIComponent(id)}/run`, {
      method: "POST",
      body: JSON.stringify({ product_ids: productIds }),
    })
  ).data;
}
export async function autoPricingStatus(
  sites: string[] = [],
): Promise<{ ok: boolean; status: number; data: unknown }> {
  return (
    await api<{ data: { ok: boolean; status: number; data: unknown } }>(
      "/admin/auto-pricing/status",
      { method: "POST", body: JSON.stringify({ sites }) },
    )
  ).data;
}

export interface MarketingContactRow {
  id: string;
  email: string;
  first_name?: string | null;
  last_name?: string | null;
  source: string;
  status: string;
  last_synced_at?: string | null;
  last_error?: string | null;
  created_at: string;
}
export async function marketingContacts(
  params: Record<string, string | number | undefined> = {},
): Promise<Paginated<MarketingContactRow>> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== "") q.set(k, String(v));
  });
  return api<Paginated<MarketingContactRow>>(`/admin/marketing/contacts?${q}`);
}
export async function syncBrevo(
  limit = 100,
): Promise<{ synced: number; failed: number; disabled?: boolean }> {
  return (
    await api<{ data: { synced: number; failed: number; disabled?: boolean } }>(
      "/admin/marketing/brevo/sync",
      { method: "POST", body: JSON.stringify({ limit }) },
    )
  ).data;
}

export interface SellerWarehouseRow {
  id: string;
  name: string;
  code: string;
  address?: { text?: string } | null;
  is_active: boolean;
  inventories_count: number;
  quantity_total: number;
  reserved_total: number;
  available_total: number;
}
export interface SellerInventoryRow {
  id: string;
  offer_id: string;
  warehouse_id: string;
  quantity: number;
  reserved_quantity: number;
  available_quantity: number;
  low_stock_threshold: number;
  warehouse?: {
    id: string;
    name: string;
    code: string;
    is_active: boolean;
  } | null;
  product: {
    name?: string | null;
    slug?: string | null;
    thumbnail_path?: string | null;
  };
  variant: { name?: string | null; sku?: string | null };
}
export const sellerWarehouses = async (): Promise<SellerWarehouseRow[]> =>
  (await api<{ data: SellerWarehouseRow[] }>("/seller/warehouses")).data;
export const createSellerWarehouse = async (input: {
  name: string;
  code: string;
  address_text?: string | null;
}): Promise<SellerWarehouseRow> =>
  (
    await api<{ data: SellerWarehouseRow }>("/seller/warehouses", {
      method: "POST",
      body: JSON.stringify(input),
    })
  ).data;
export const updateSellerWarehouse = async (
  id: string,
  input: Partial<{
    name: string;
    code: string;
    address_text: string | null;
    is_active: boolean;
  }>,
): Promise<SellerWarehouseRow> =>
  (
    await api<{ data: SellerWarehouseRow }>(
      `/seller/warehouses/${encodeURIComponent(id)}`,
      { method: "PUT", body: JSON.stringify(input) },
    )
  ).data;
export const deleteSellerWarehouse = async (id: string): Promise<void> =>
  api(`/seller/warehouses/${encodeURIComponent(id)}`, { method: "DELETE" });
export const sellerInventories = async (
  warehouseId = "",
): Promise<SellerInventoryRow[]> =>
  (
    await api<{ data: SellerInventoryRow[] }>(
      `/seller/inventories${warehouseId ? `?warehouse_id=${encodeURIComponent(warehouseId)}` : ""}`,
    )
  ).data;
export const adjustSellerInventory = async (input: {
  offer_id: string;
  warehouse_id: string;
  quantity: number;
  low_stock_threshold?: number;
  reason?: string;
}): Promise<void> => {
  await api("/seller/inventories/adjust", {
    method: "POST",
    body: JSON.stringify(input),
  });
};

export interface SystemHealthData {
  overall: boolean;
  database: {
    ok: boolean;
    driver: string;
    version?: string | null;
    latency_ms?: number | null;
    error?: string;
  };
  redis: {
    ok: boolean;
    client: string;
    response?: string;
    latency_ms?: number | null;
    error?: string;
  };
  cache: { ok: boolean; store: string; error?: string };
  queue: { connection: string };
  session: { driver: string };
  scheduler: { last_heartbeat?: string | null; healthy: boolean };
  storage: { free_bytes?: number | null; total_bytes?: number | null };
  backup?: {
    status: string;
    completed_at?: string | null;
    size_bytes: number;
  } | null;
  runtime: { php: string; environment: string; debug: boolean };
}
export const systemHealth = async (): Promise<SystemHealthData> =>
  (await api<{ data: SystemHealthData }>("/admin/system/health")).data;
