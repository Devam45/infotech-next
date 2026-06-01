import { ProductsTableClient } from "./ProductsTableClient";
import type { Product, Category } from "@/ports/types";

interface Props {
  products: Product[];
  categories: Category[];
}

/**
 * Thin server-side shell. Selection state and the bulk-action bar live in the
 * Client child; rendering layout is shared.
 */
export function ProductsTable(props: Props) {
  return <ProductsTableClient {...props} />;
}
