import type {
  CartPayload,
  Content,
  Paginated,
  PriceHistoryPoint,
  Product,
  ProductQuestion,
  ProductReview,
} from "@/types/api";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000/api/v1";
const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? "2.1.0";
const APP_HEADERS = {
  "X-App-Name": "storefront",
  "X-App-Platform": "web",
  "X-App-Version": APP_VERSION,
};

type NextFetchOptions = RequestInit & {
  next?: { revalidate?: number; tags?: string[] };
};

export class StorefrontValidationError extends Error {
  errors: Record<string, string[]>;
  constructor(
    message: string,
    errors: Record<string, string[]> = {},
    readonly status = 422,
  ) {
    super(message);
    this.name = "StorefrontValidationError";
    this.errors = errors;
  }
}

async function request<T>(
  path: string,
  options: NextFetchOptions = {},
): Promise<T> {
  const fetchOptions = {
    ...options,
    headers: { Accept: "application/json", ...APP_HEADERS, ...options.headers },
    next: options.next ?? { revalidate: 60 },
  } as NextFetchOptions;
  const base = typeof window === "undefined"
    ? process.env.API_INTERNAL_URL || API_BASE_URL
    : process.env.NEXT_PUBLIC_STOREFRONT_PREVIEW === "1" ? "/preview-commerce" : API_BASE_URL;
  const response = await fetch(`${base.replace(/\/+$/, "")}${path}`, fetchOptions);
  if (!response.ok)
    throw new Error(`API request failed with status ${response.status}.`);
  return (await response.json()) as T;
}

function customerToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("bd_customer_token");
}

function cartToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("bd_cart_token");
}

function normalizeRouteSegment(value: string): string {
  let current = value.trim();
  for (let i = 0; i < 3; i += 1) {
    try {
      const decoded = decodeURIComponent(current);
      if (decoded === current) break;
      current = decoded;
    } catch {
      break;
    }
  }
  return current.replace(/^\/+|\/+$/g, "");
}

async function clientRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  let response: Response;
  try {
    const base = process.env.NEXT_PUBLIC_STOREFRONT_PREVIEW === "1" ? "/preview-commerce" : API_BASE_URL;
    response = await fetch(`${base}${path}`, {
      ...options,
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...APP_HEADERS,
        ...(customerToken()
          ? { Authorization: `Bearer ${customerToken()}` }
          : {}),
        ...(cartToken() ? { "X-Cart-Token": cartToken()! } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new StorefrontValidationError(
      "ارتباط با سرور برقرار نشد. اتصال اینترنت و در دسترس بودن سرور را بررسی کنید.",
      {},
      0,
    );
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new StorefrontValidationError(
      payload?.message ?? "ارتباط با سرور انجام نشد.",
      payload?.errors ?? {},
      response.status,
    );
  if (payload?.cart_token && typeof window !== "undefined")
    window.localStorage.setItem("bd_cart_token", payload.cart_token);
  return payload as T;
}

export interface HeartbeatPayload {
  data: {
    server_time: string;
    auth: {
      has_token: boolean;
      token_valid: boolean | null;
      authenticated: boolean;
      user?: {
        id: string;
        name: string;
        email: string;
        mobile?: string | null;
      } | null;
    };
    cart: { token?: string | null; items_count: number };
    version: {
      current: string;
      latest_version: string;
      minimum_version: string;
      update_available: boolean;
      force_update: boolean;
      maintenance: boolean;
      message?: string | null;
    };
  };
}

export interface StoreExperiencePayload {
  data: {
    years: number;
    users: number;
    products: number;
    successful_orders: number;
    return_free_rate: number;
    returning_customers: number;
    approved_reviews: number;
  };
}

export interface ExpressDeliveryPayload {
  data: {
    available: boolean;
    province?: string | null;
    city?: string | null;
    title?: string;
    subtitle?: string;
    products: Product[];
  };
}
export interface CatalogFacetValue {
  value: string;
  count: number;
}
export interface CatalogFacet {
  key: string;
  label: string;
  values: CatalogFacetValue[];
}
export interface CatalogFacetsPayload {
  data: { attributes: CatalogFacet[] };
}

export interface CatalogLanding {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  image_path?: string | null;
  logo_path?: string | null;
  parent_id?: string | null;
  products_count?: number;
  meta_title?: string | null;
  meta_description?: string | null;
  seo_content_top?: string | null;
  seo_content_bottom?: string | null;
  seo_content?: string | null;
  seo_faq?: Array<{ question?: string; answer?: string }> | null;
  filter_schema?: Record<string, unknown> | null;
  landing_layout?: Record<string, unknown> | null;
  seo?: {
    meta_title?: string | null;
    meta_description?: string | null;
    canonical_url?: string | null;
    robots_index?: boolean;
    robots_follow?: boolean;
    og_title?: string | null;
    og_description?: string | null;
    og_image?: string | null;
    schema_type?: string | null;
    schema_payload?: Record<string, unknown> | null;
  } | null;
}

export const api = {
  storeExperience: (): Promise<StoreExperiencePayload> =>
    request("/store/experience", { next: { revalidate: 600 } }),
  heartbeat: (): Promise<HeartbeatPayload> => clientRequest("/heartbeat"),
  expressDelivery3h: (
    province: string,
    city: string,
  ): Promise<ExpressDeliveryPayload> =>
    request(
      `/delivery/express-3h?province=${encodeURIComponent(province)}&city=${encodeURIComponent(city)}`,
      { next: { revalidate: 60 } },
    ),
  products: (query = ""): Promise<Paginated<Product>> =>
    request(`/products${query}`),
  productFacets: (query = ""): Promise<CatalogFacetsPayload> =>
    request(`/products/facets${query}`, { next: { revalidate: 120 } }),
  product: (slug: string): Promise<{ data: Product }> =>
    request(`/products/${encodeURIComponent(slug)}`),
  suggestions: (
    query: string,
  ): Promise<{
    data: {
      products: Product[];
      categories: Array<{ id: string; name: string; slug: string }>;
      brands: Array<{ id: string; name: string; slug: string }>;
    };
  }> =>
    request(`/catalog/suggestions?q=${encodeURIComponent(query)}`, {
      next: { revalidate: 0 },
    }),
  compareProducts: (ids: string[]): Promise<{ data: Product[] }> =>
    request(`/catalog/compare?ids=${encodeURIComponent(ids.join(","))}`, {
      next: { revalidate: 30 },
    }),
  productPromotions: (
    productId: string,
  ): Promise<{
    data: Array<{
      id: string;
      name: string;
      label: string;
      code?: string | null;
      application_mode: "code" | "automatic";
      type: "percent" | "fixed" | "fixed_total";
      amount: number;
      maximum_discount?: number | null;
      required_product_ids: string[];
      discount_product_ids: string[];
      required_product_quantities: Record<string, number>;
      products: Product[];
    }>;
  }> =>
    request(`/products/${encodeURIComponent(productId)}/promotions`, {
      next: { revalidate: 60 },
    }),
  priceHistory: (productId: string): Promise<{ data: PriceHistoryPoint[] }> =>
    request(`/products/${encodeURIComponent(productId)}/price-history`, {
      next: { revalidate: 60 },
    }),
  productQuestions: (productId: string): Promise<Paginated<ProductQuestion>> =>
    request(`/products/${encodeURIComponent(productId)}/questions`, {
      next: { revalidate: 30 },
    }),
  submitQuestion: (
    productId: string,
    input: { author_name: string; author_email?: string; body: string },
  ): Promise<{ message: string; data: ProductQuestion }> =>
    clientRequest(`/products/${encodeURIComponent(productId)}/questions`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  createPriceAlert: (
    productId: string,
    input: {
      mobile?: string;
      email?: string;
      target_price?: number;
      notify_on_available?: boolean;
    },
  ): Promise<{ message: string; data: { id: string } }> =>
    clientRequest(`/products/${encodeURIComponent(productId)}/price-alerts`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  categories: (): Promise<{ data: CatalogLanding[] }> =>
    request("/catalog/categories"),
  category: (slug: string): Promise<{ data: CatalogLanding }> =>
    request(`/catalog/categories/${encodeURIComponent(slug)}`),
  brands: (): Promise<{ data: CatalogLanding[] }> => request("/catalog/brands"),
  brand: (slug: string): Promise<{ data: CatalogLanding }> =>
    request(`/catalog/brands/${encodeURIComponent(slug)}`),
  reviews: (query = ""): Promise<Paginated<ProductReview>> =>
    request(`/reviews${query}`),
  productReviews: (
    productId: string,
  ): Promise<
    Paginated<ProductReview> & { summary?: { average: number; count: number } }
  > => request(`/products/${encodeURIComponent(productId)}/reviews`),
  submitReview: (
    productId: string,
    input: {
      author_name: string;
      author_email?: string;
      rating: number;
      title?: string;
      body: string;
      pros?: string[];
      cons?: string[];
    },
  ): Promise<{ message: string; data: ProductReview }> =>
    clientRequest(`/products/${encodeURIComponent(productId)}/reviews`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  posts: (query = ""): Promise<Paginated<Content>> =>
    request(`/blog/posts${query}`),
  post: (slug: string): Promise<{ data: Content }> =>
    request(`/blog/${encodeURIComponent(normalizeRouteSegment(slug))}`, {
      next: { revalidate: 0 },
    }),
  togglePostLike: async (
    slug: string,
  ): Promise<{ liked: boolean; likes_count: number }> =>
    (
      await clientRequest<{ data: { liked: boolean; likes_count: number } }>(
        `/blog/${encodeURIComponent(normalizeRouteSegment(slug))}/like`,
        { method: "POST" },
      )
    ).data,
  page: (slug: string): Promise<{ data: Content }> =>
    request(`/pages/${encodeURIComponent(slug)}`),
  menu: (
    location: string,
  ): Promise<{
    data: { id: string; name: string; location: string; items: MenuItem[] };
  }> => request(`/menus/${encodeURIComponent(location)}`),
  terms: (
    taxonomy: string,
  ): Promise<{ data: Array<{ name: string; slug: string; count: number }> }> =>
    request(`/blog/taxonomies/${encodeURIComponent(taxonomy)}`),
  settings: (): Promise<{ data: Record<string, unknown> }> =>
    request("/settings/public"),
  newsletterSubscribe: (email: string): Promise<{ message?: string }> =>
    clientRequest("/newsletter/subscribe", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),
  cart: (): Promise<CartPayload> => clientRequest("/cart"),
  addToCart: (
    offerId: string,
    quantity = 1,
    warrantyId?: string | null,
  ): Promise<CartPayload> =>
    clientRequest("/cart/items", {
      method: "POST",
      body: JSON.stringify({
        offer_id: offerId,
        quantity,
        warranty_id: warrantyId || null,
      }),
    }),
  updateCartItem: (
    itemId: string,
    input: number | { quantity?: number; warranty_id?: string | null },
  ): Promise<CartPayload> =>
    clientRequest(`/cart/items/${itemId}`, {
      method: "PUT",
      body: JSON.stringify(
        typeof input === "number" ? { quantity: input } : input,
      ),
    }),
  removeCartItem: (itemId: string): Promise<CartPayload> =>
    clientRequest(`/cart/items/${itemId}`, { method: "DELETE" }),
  checkoutOptions: (
    location: { province?: string; city?: string; postal_code?: string } = {},
  ): Promise<{
    shipping_zone?: { id: string; name: string } | null;
    shipping_methods: Array<{
      id: string;
      name: string;
      code?: string;
      description?: string | null;
      cost: number;
      free_above?: number | null;
      estimated_days_min?: number | null;
      estimated_days_max?: number | null;
      same_day?: boolean;
      cutoff_time?: string | null;
      delivery_options?: Array<{
        slot_id: string;
        date: string;
        label: string;
        starts_at: string;
        ends_at: string;
        extra_cost: number;
      }>;
    }>;
    payment_methods: Array<{ code: string; name: string }>;
    wallet?: { balance: number; status: string } | null;
  }> => {
    const query = new URLSearchParams();
    Object.entries(location).forEach(([key, value]) => {
      if (value) query.set(key, value);
    });
    return clientRequest(
      `/checkout/options${query.size ? `?${query.toString()}` : ""}`,
    );
  },
  promotionPreview: (
    couponCode = "",
  ): Promise<{
    subtotal: number;
    discount_total: number;
    payable_before_shipping: number;
    applied: Array<{
      coupon_id: string;
      code: string;
      name: string;
      label: string;
      discount: number;
      scope: string;
      application_mode: string;
    }>;
    suggestions: Array<{
      id: string;
      code?: string | null;
      name: string;
      label: string;
      scope: string;
      application_mode: string;
      eligible: boolean;
      discount: number;
      reason?: string | null;
    }>;
  }> =>
    clientRequest("/checkout/promotion-preview", {
      method: "POST",
      body: JSON.stringify({ coupon_code: couponCode || null }),
    }),
  checkout: (
    input: Record<string, unknown>,
  ): Promise<{
    message: string;
    data: { id: string; number: string; grand_total: number };
  }> =>
    clientRequest("/checkout", {
      method: "POST",
      body: JSON.stringify({ ...input, cart_token: cartToken() }),
    }),
  loginCustomer: (
    identifier: string,
    password: string,
  ): Promise<{
    token: string;
    user: { id: string; name: string; email: string; mobile?: string | null };
  }> =>
    clientRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        identifier,
        password,
        device_name: "storefront-web",
      }),
    }),
  requestCustomerOtp: (
    identifier: string,
  ): Promise<{ message: string; debug_code?: string | null }> =>
    clientRequest("/auth/otp/request", {
      method: "POST",
      body: JSON.stringify({ identifier }),
    }),
  verifyCustomerOtp: (
    identifier: string,
    code: string,
  ): Promise<{
    token: string;
    user: { id: string; name: string; email: string; mobile?: string | null };
  }> =>
    clientRequest("/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify({
        identifier,
        code,
        device_name: "storefront-web-otp",
      }),
    }),
  notifications: (): Promise<
    Paginated<{
      id: string;
      data: {
        topic?: string;
        title?: string;
        body?: string;
        action_url?: string | null;
        severity?: string;
        meta?: Record<string, unknown>;
      };
      read_at?: string | null;
      created_at: string;
    }>
  > => clientRequest("/notifications"),
  notificationUnreadCount: (): Promise<{ count: number }> =>
    clientRequest("/notifications/unread-count"),
  markNotificationRead: (id: string): Promise<void> =>
    clientRequest(`/notifications/${encodeURIComponent(id)}/read`, {
      method: "PATCH",
    }),
  markAllNotificationsRead: (): Promise<void> =>
    clientRequest("/notifications/read-all", { method: "POST" }),
  registerDevice: (token: string): Promise<unknown> =>
    clientRequest("/devices", {
      method: "POST",
      body: JSON.stringify({
        platform: "web",
        app_name: "storefront",
        token,
        device_name: navigator.userAgent.slice(0, 140),
      }),
    }),
  me: (): Promise<{
    data: { id: string; name: string; email: string; mobile?: string | null };
  }> => clientRequest("/auth/me"),
  setPassword: (
    password: string,
    passwordConfirmation: string,
  ): Promise<{ message: string }> =>
    clientRequest("/auth/password", {
      method: "PUT",
      body: JSON.stringify({
        password,
        password_confirmation: passwordConfirmation,
      }),
    }),
  logout: (): Promise<{ message: string }> =>
    clientRequest("/auth/logout", { method: "POST" }),
  accountOrders: (): Promise<
    Paginated<{
      id: string;
      number: string;
      status: string;
      payment_status: string;
      grand_total: number;
      created_at: string;
      items?: Array<{
        id: string;
        product_name?: string;
        variant_name?: string | null;
        quantity?: number;
        line_total?: number;
        seller_id?: string | null;
        seller?: {
          id: string;
          name: string;
          logo_path?: string | null;
          rating_average?: number;
          rating_count?: number;
          satisfaction_rate?: number;
          performance_badge?: string | null;
        } | null;
      }>;
    }>
  > => clientRequest("/account/orders"),
  reviewSeller: (
    orderId: string,
    input: {
      seller_id: string;
      rating: number;
      delivery_rating?: number;
      packaging_rating?: number;
      body?: string;
    },
  ): Promise<{ message: string }> =>
    clientRequest(
      `/account/orders/${encodeURIComponent(orderId)}/seller-reviews`,
      { method: "POST", body: JSON.stringify(input) },
    ),
  accountReturnRequests: (): Promise<{
    data: Array<{
      id: string;
      order_id: string;
      order_item_id: string;
      seller_id: string;
      reason: string;
      description?: string | null;
      status: string;
      seller_note?: string | null;
      resolved_at?: string | null;
      created_at: string;
      order?: { id: string; number: string; status: string };
      order_item?: {
        id: string;
        product_name: string;
        variant_name?: string | null;
        quantity: number;
        line_total: number;
      };
      seller?: { id: string; name: string; logo_path?: string | null };
    }>;
  }> => clientRequest("/account/return-requests"),
  createReturnRequest: (
    orderItemId: string,
    input: { reason: string; description?: string },
  ): Promise<{ message: string; data: { id: string } }> =>
    clientRequest(
      `/account/order-items/${encodeURIComponent(orderItemId)}/return-requests`,
      { method: "POST", body: JSON.stringify(input) },
    ),

  accountWallet: (): Promise<{
    data: {
      account: { balance: number; blocked_balance: number; status: string };
      transactions: Paginated<{
        id: string;
        direction: "credit" | "debit";
        type: string;
        amount: number;
        balance_after: number;
        reference?: string | null;
        description?: string | null;
        created_at: string;
      }>;
    };
  }> => clientRequest("/account/wallet"),
  updateProfile: (input: {
    name: string;
    email: string;
    mobile?: string | null;
  }): Promise<{
    message: string;
    data: { id: string; name: string; email: string; mobile?: string | null };
  }> =>
    clientRequest("/account/profile", {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  addresses: (): Promise<{
    data: Array<{
      id: string;
      title: string;
      recipient_name: string;
      mobile: string;
      province: string;
      city: string;
      address: string;
      postal_code?: string | null;
      national_id?: string | null;
      latitude?: number | null;
      longitude?: number | null;
      is_default: boolean;
    }>;
  }> => clientRequest("/account/addresses"),
  addAddress: (
    input: Record<string, unknown>,
  ): Promise<{ data: { id: string } }> =>
    clientRequest("/account/addresses", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  deleteAddress: (id: string): Promise<{ message: string }> =>
    clientRequest(`/account/addresses/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
  wishlist: (): Promise<{ data: Product[] }> =>
    clientRequest("/account/wishlist"),
  toggleWishlist: (productId: string): Promise<{ active: boolean }> =>
    clientRequest(`/account/wishlist/${encodeURIComponent(productId)}`, {
      method: "POST",
    }),
};

export interface MenuItem {
  id: string;
  label: string;
  url?: string | null;
  target?: string | null;
  css_classes?: string[] | null;
  children?: MenuItem[];
}

export interface BlogComment {
  id: string;
  author_name: string;
  body: string;
  created_at?: string | null;
  replies?: BlogComment[];
}

export const blogComments = (
  contentId: string,
): Promise<Paginated<BlogComment>> =>
  clientRequest(`/blog/${encodeURIComponent(contentId)}/comments`);

export const submitBlogComment = (
  contentId: string,
  input: {
    author_name: string;
    author_email: string;
    body: string;
    parent_id?: string | null;
  },
): Promise<{ message: string }> =>
  clientRequest(`/blog/${encodeURIComponent(contentId)}/comments`, {
    method: "POST",
    body: JSON.stringify(input),
  });
