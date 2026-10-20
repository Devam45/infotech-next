/**
 * Full display title for a product: "Dell Inspiron 15", without doubling
 * the brand when the owner already typed it into the name
 * ("Acer Nitro V 15" stays "Acer Nitro V 15", not "Acer Acer Nitro V 15").
 */
export function productTitle(brand: string | null | undefined, name: string): string {
  const b = brand?.trim();
  if (!b) return name;
  return name.trim().toLowerCase().startsWith(b.toLowerCase()) ? name : `${b} ${name}`;
}
