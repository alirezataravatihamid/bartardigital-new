export interface CatalogRouteParams {
  q?: string;
  brand?: string;
  brands?: string;
  category?: string;
  min_price?: string;
  max_price?: string;
  in_stock?: string;
  rating?: string;
  sort?: string;
  page?: string;
  sale?: string;
  featured?: string;
  attributes?: string;
}

const clean = (value?: string) => value?.trim() || undefined;

function encodeSpecs(raw?: string): string | undefined {
  if (!raw) return undefined;
  try {
    const source = JSON.parse(raw) as Record<string, string | string[]>;
    const pairs = Object.entries(source).flatMap(([key, value]) => {
      const values = Array.isArray(value) ? value : [value];
      return values.filter(Boolean).map((item) => `${encodeURIComponent(key)}=${encodeURIComponent(String(item))}`);
    });
    return pairs.length ? pairs.join("~") : undefined;
  } catch { return undefined; }
}

function decodeSpecs(raw?: string): string | undefined {
  if (!raw) return undefined;
  const output: Record<string, string[]> = {};
  raw.split("~").forEach((pair) => {
    const eq = pair.indexOf("=");
    if (eq < 1) return;
    const key = decodeURIComponent(pair.slice(0, eq));
    const value = decodeURIComponent(pair.slice(eq + 1));
    if (!key || !value) return;
    output[key] = [...new Set([...(output[key] || []), value])];
  });
  return Object.keys(output).length ? JSON.stringify(output) : undefined;
}

export function buildCatalogPath(input: CatalogRouteParams): string {
  const params: CatalogRouteParams = {};
  Object.entries(input).forEach(([key, value]) => {
    const normalized = clean(value);
    if (normalized) params[key as keyof CatalogRouteParams] = normalized;
  });
  if (params.sort === "newest") delete params.sort;
  if (params.page === "1") delete params.page;
  if (params.brands) delete params.brand;

  const keys = Object.keys(params);
  if (!keys.length) return "/products";
  if (keys.length === 1 && params.category) return `/category/${encodeURIComponent(params.category)}`;
  if (keys.length === 1 && params.brand) return `/brand/${encodeURIComponent(params.brand)}`;
  if (keys.length === 1 && params.q) return `/search/${encodeURIComponent(params.q)}`;

  const segments: string[] = [];
  if (params.q) segments.push("search", encodeURIComponent(params.q));
  if (params.category) segments.push("category", encodeURIComponent(params.category));
  if (params.brands) segments.push("brands", encodeURIComponent(params.brands));
  else if (params.brand) segments.push("brand", encodeURIComponent(params.brand));
  if (params.min_price || params.max_price) segments.push("price", `${params.min_price || "0"}-${params.max_price || "max"}`);
  if (params.in_stock === "1") segments.push("stock", "available");
  if (params.rating) segments.push("rating", params.rating);
  if (params.sale === "1") segments.push("sale", "active");
  if (params.featured === "1") segments.push("featured", "yes");
  const specs = encodeSpecs(params.attributes);
  if (specs) segments.push("specs", specs);
  if (params.sort) segments.push("sort", params.sort);
  if (params.page) segments.push("page", params.page);
  return `/catalog/${segments.join("/")}`;
}

export function parseCatalogSegments(segments: string[]): CatalogRouteParams {
  const output: CatalogRouteParams = {};
  for (let index = 0; index < segments.length; index += 2) {
    const key = segments[index];
    const raw = segments[index + 1] || "";
    const value = key === "specs" ? raw : decodeURIComponent(raw);
    if (key === "search") output.q = value;
    else if (key === "category") output.category = value;
    else if (key === "brand") output.brand = value;
    else if (key === "brands") output.brands = value;
    else if (key === "price") {
      const [min, max] = value.split("-");
      if (min && min !== "0") output.min_price = min;
      if (max && max !== "max") output.max_price = max;
    } else if (key === "stock" && value === "available") output.in_stock = "1";
    else if (key === "rating") output.rating = value;
    else if (key === "sale") output.sale = "1";
    else if (key === "featured") output.featured = "1";
    else if (key === "specs") output.attributes = decodeSpecs(value);
    else if (key === "sort") output.sort = value;
    else if (key === "page") output.page = value;
  }
  return output;
}
