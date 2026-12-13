import { formatPrice } from "@/lib/utils";
import type { Product } from "@/types";
import Image from "next/image";
import Link from "next/link";

export interface ProductCardProps {
  product: Pick<
    Product,
    "id" | "name" | "slug" | "price" | "currency" | "images"
  >;
}

export function ProductCard({ product }: ProductCardProps) {
  return (
    <Link
      href={`/shop/${product.slug}`}
      className="group block overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-md"
    >
      <div className="relative aspect-[4/5] bg-pearl">
        {product.images[0] ? (
          <Image
            src={product.images[0]}
            alt={product.name}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            sizes="(max-width: 768px) 50vw, 25vw"
          />
        ) : null}
      </div>
      <div className="space-y-1 p-4">
        <h3 className="font-display text-lg text-obsidian">{product.name}</h3>
        <p className="text-sm font-semibold text-gold">
          {formatPrice(product.price, product.currency)}
        </p>
      </div>
    </Link>
  );
}
