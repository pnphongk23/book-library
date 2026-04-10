import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { SupabaseClient } from "@supabase/supabase-js";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export async function generateUniqueSlug(
  supabase: SupabaseClient,
  table: "books" | "chapters" | "categories",
  baseSlug: string,
  options?: {
    excludeId?: string;
    scopeColumn?: string;
    scopeValue?: string;
  }
): Promise<string> {
  // Normalize the base slug
  let normalizedSlug = slugify(baseSlug);
  if (!normalizedSlug) {
    normalizedSlug = "untitled";
  }

  // Build query
  let query = supabase
    .from(table)
    .select("slug")
    .ilike("slug", `${normalizedSlug}%`);

  // Add scope filter if provided
  if (options?.scopeColumn && options?.scopeValue) {
    query = query.eq(options.scopeColumn, options.scopeValue);
  }

  // Add exclude filter if provided
  if (options?.excludeId) {
    query = query.neq("id", options.excludeId);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error checking slug uniqueness:", error);
    return normalizedSlug;
  }

  // Extract all slugs from result
  const existingSlugs = (data || []).map((row: { slug: string }) => row.slug);

  // If normalized slug not in results, return it
  if (!existingSlugs.includes(normalizedSlug)) {
    return normalizedSlug;
  }

  // Find all numeric suffixes following the exact pattern {baseSlug}-{number}
  const suffixPattern = new RegExp(`^${normalizedSlug}-(\\d+)$`);
  const suffixes: number[] = [];

  for (const slug of existingSlugs) {
    const match = slug.match(suffixPattern);
    if (match) {
      suffixes.push(parseInt(match[1], 10));
    }
  }

  // Find max suffix and return next one
  const maxSuffix = suffixes.length > 0 ? Math.max(...suffixes) : 1;
  return `${normalizedSlug}-${maxSuffix + 1}`;
}

export function formatPrice(cents: number): string {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;

  return new Intl.DateTimeFormat("vi-VN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}
