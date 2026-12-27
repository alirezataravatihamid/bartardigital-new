import { connection } from "next/server";

export async function GET() {
  await connection();
  const api = process.env.API_INTERNAL_URL
    ?? process.env.NEXT_PUBLIC_API_URL
    ?? "http://127.0.0.1:8000/api/v1";

  try {
    const response = await fetch(`${api.replace(/\/+$/, "")}/sitemap.xml`, {
      next: { revalidate: 900 },
      signal: AbortSignal.timeout(5000),
    });
    if (response.ok && response.headers.get("content-type")?.includes("xml")) {
      return new Response(response.body, {
        headers: {
          "Content-Type": "application/xml; charset=UTF-8",
          "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600",
        },
      });
    }
  } catch {
    // Crawlers can retry during a temporary catalog outage.
  }

  return new Response(null, { status: 503, headers: { "Retry-After": "300" } });
}
