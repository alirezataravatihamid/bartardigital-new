export interface ProductOffer {
  id: string;
  price: number;
  compare_at_price?: number | null;
  warranty?: string | null;
  stock?: number;
  lead_time_days?: number;
  is_active?: boolean;
  is_best_price?: boolean;
  seller?: { id?: string; name: string; status?: string | null; logo_path?: string | null; rating_average?: number; rating_count?: number; satisfaction_rate?: number; on_time_delivery_rate?: number; successful_orders?: number; performance_badge?: string | null } | null;
}

export interface ProductVariant {
  id: string;
  name: string;
  sku: string;
  attributes?: Record<string, string>;
  image_path?: string | null;
  weight_grams?: number | null;
  offers: ProductOffer[];
}

export interface ProductQuestionAnswer {
  id: string;
  author_name: string;
  body: string;
  is_official: boolean;
  created_at?: string | null;
}

export interface ProductQuestion {
  id: string;
  author_name: string;
  body: string;
  is_answered: boolean;
  created_at?: string | null;
  answers: ProductQuestionAnswer[];
}

export interface PriceHistoryPoint {
  price: number;
  compare_at_price?: number | null;
  stock: number;
  captured_at: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku?: string | null;
  product_type?: string;
  short_description?: string | null;
  description?: string | null;
  expert_review?: string | null;
  highlights?: string[];
  faq?: Array<{ question?: string; answer?: string }>;
  custom_tabs?: Array<{ title?: string; content?: string }>;
  video_urls?: string[];
  review_summary?: Record<string, number | string>;
  thumbnail_path?: string | null;
  gallery?: string[];
  specifications?: Record<string, unknown>;
  attributes?: Record<string, unknown>;
  dimensions?: Record<string, unknown> | null;
  purchase_note?: string | null;
  badge_text?: string | null;
  authenticity?: "original" | "non_original" | "unknown" | string;
  return_policy?: string | null;
  commerce_options?: Record<string, unknown>;
  shipping_options?: Record<string, unknown>;
  tax_options?: Record<string, unknown>;
  linked_products?: Record<string, string[]> | string[];
  status?: string;
  sale_starts_at?: string | null;
  sale_ends_at?: string | null;
  sale_countdown_enabled?: boolean;
  is_featured?: boolean;
  allow_reviews?: boolean;
  price?: number | null;
  compare_at_price?: number | null;
  stock?: number | null;
  seller_count?: number;
  rating_average?: number;
  reviews_count?: number;
  questions_count?: number | null;
  best_offer?: ProductOffer | null;
  warranties?: Array<{ id: string; name: string; code?: string; provider_name?: string | null; duration_months?: number | null; pricing_type?: "fixed" | "percent"; amount?: number; min_amount?: number | null; max_amount?: number | null; price: number; is_default?: boolean; }>;
  brand?: { id?: string; name: string; slug: string; logo_path?: string | null } | null;
  category?: { id?: string; name: string; slug: string; image_path?: string | null } | null;
  variants?: ProductVariant[];
  questions?: ProductQuestion[];
  price_history?: PriceHistoryPoint[];
  seo?: { title?: string | null; description?: string | null; canonical_url?: string | null; robots?: string | null; schema_type?: string | null } | null;
}

export interface CartItem {
  id: string;
  offer_id: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  warranty_price: number;
  available_stock: number;
  product: { id?: string; name: string; slug: string; thumbnail_path?: string | null; shipping_options?: Record<string, unknown> };
  variant: { name: string; sku: string; attributes?: Record<string, string> };
  seller: { id: string; name: string };
  warranty?: { id: string; name: string; price: number } | null;
  available_warranties?: Array<{ id: string; name: string; provider_name?: string | null; duration_months?: number | null; price: number; is_default?: boolean }>;
}

export interface CartPayload {
  cart_token: string | null;
  data: { id: string; currency: string; items: CartItem[]; items_count: number; subtotal: number; products_subtotal?: number; warranty_total?: number };
}

export interface SeoMetadata {
  meta_title?: string;
  meta_description?: string;
  canonical_url?: string;
  robots_index?: boolean;
  robots_follow?: boolean;
  og_title?: string;
  og_description?: string;
  og_image?: string;
  twitter_card?: "summary" | "summary_large_image";
  schema_type?: string;
  schema_json?: Record<string, unknown>;
}

export interface Content {
  id: string;
  title: string;
  slug: string;
  excerpt?: string;
  content?: string;
  comment_status?: string;
  type?: { id?: string; key?: string; name?: string };
  published_at?: string;
  updated_at?: string;
  reading_time_minutes?: number;
  views_count?: number;
  likes_count?: number;
  author?: { id?: string; name: string; avatar_path?: string | null; editorial_title?: string | null; editorial_bio?: string | null };
  last_editor?: { id?: string; name: string; avatar_path?: string | null; editorial_title?: string | null; editorial_bio?: string | null; edited_at?: string | null } | null;
  featured_media?: { url?: string; alt?: string };
  terms?: Array<{ taxonomy: string; name: string; slug: string }>;
  seo?: SeoMetadata;
  related?: Content[];
}

export interface Paginated<T> {
  data: T[];
  links?: Record<string, string | null>;
  meta?: { current_page?: number; last_page?: number; total?: number };
}

export interface ProductReview {
  id: string;
  author_name: string;
  rating: number;
  title?: string | null;
  body: string;
  pros?: string[];
  cons?: string[];
  is_verified_purchase: boolean;
  created_at?: string | null;
  product?: { id: string; name: string; slug: string; thumbnail_path?: string | null } | null;
}
