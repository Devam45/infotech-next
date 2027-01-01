"use client";

/** Products side by side: price, condition and stock, then every spec one of them has. */

import Link from "next/link";
import type { SearchInventoryResult } from "@/core/agent/ToolDispatcher";
import { useI18n } from "@/i18n/client";
import { publicPriceLabel } from "@/i18n/format";
import { productTitle } from "@/lib/product-title";
import { cn } from "@/lib/utils";

export function CompareTable({ products }: { products: SearchInventoryResult["products"] }) {
  const { t, locale } = useI18n();
  const specs = [...new Set(products.flatMap((p) => Object.keys(p.specs ?? {})))];
  const rows: Array<[string, string[]]> = [
    [
      t.chat.compare.price,
      products.map((p) =>
        publicPriceLabel(p.priceMin, p.priceMax, locale, {
          onRequest: t.common.priceOnRequest,
          approx: t.common.approxPrice,
        }),
      ),
    ],
    [
      t.chat.compare.condition,
      products.map(
        (p) => t.product.condition[p.condition as keyof typeof t.product.condition] ?? p.condition,
      ),
    ],
    [
      t.product.availability,
      products.map((p) => (p.inStock ? t.common.inStock : t.common.outOfStock)),
    ],
    ...specs.map((key): [string, string[]] => [
      key,
      products.map((p) => String(p.specs?.[key] ?? t.chat.compare.missing)),
    ]),
  ];

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the keyboard scrolls it
    <div tabIndex={0} className="surface w-full overflow-x-auto">
      <table className="w-full min-w-max border-collapse text-left text-[15px] leading-snug">
        <thead>
          <tr className="align-bottom">
            <td className="sticky left-0 bg-paper" />
            {products.map((p) => (
              <th key={p.id} scope="col" className="w-40 max-w-40 px-3 pb-3 pt-4">
                <Link
                  href={p.url}
                  className="font-display text-base leading-tight underline decoration-line underline-offset-4 hover:decoration-current"
                >
                  {productTitle(p.brand, p.name)}
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, values]) => {
            const same = values.every((v) => v === values[0]);
            return (
              <tr key={name} className="border-t border-line align-top">
                <th
                  scope="row"
                  className="sticky left-0 w-28 max-w-28 break-words bg-paper py-2.5 pl-4 pr-3 font-medium text-ink-soft"
                >
                  {name}
                </th>
                {values.map((value, i) => (
                  <td
                    key={products[i]!.id}
                    className={cn(
                      "w-40 max-w-40 break-words px-3 py-2.5",
                      same ? "text-ink-soft" : "font-bold",
                    )}
                  >
                    {value}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
