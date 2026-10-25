/**
 * The product list's filters (search, category, brand, page) carried
 * through an edit, so saving a product returns to the same place in the
 * list. Only these keys survive, and the result is always a
 * /admin/products URL, so a crafted `back` value cannot redirect elsewhere.
 */

const LIST_KEYS = ["q", "category", "brand", "page"] as const;

export function listQuery(params: Record<string, string | undefined> | URLSearchParams): string {
  const from = params instanceof URLSearchParams ? params : new URLSearchParams();
  if (!(params instanceof URLSearchParams)) {
    for (const [k, v] of Object.entries(params)) if (v) from.set(k, v);
  }
  const to = new URLSearchParams();
  for (const key of LIST_KEYS) {
    const value = from.get(key);
    if (value) to.set(key, value);
  }
  return to.toString();
}

export function productListUrl(back: string | null | undefined, extra: Record<string, string>) {
  const params = new URLSearchParams(listQuery(new URLSearchParams(back ?? "")));
  for (const [k, v] of Object.entries(extra)) params.set(k, v);
  return `/admin/products?${params}`;
}

export function editProductUrl(id: string, back: string): string {
  return back
    ? `/admin/products/${id}/edit?back=${encodeURIComponent(back)}`
    : `/admin/products/${id}/edit`;
}
