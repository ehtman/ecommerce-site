/**
 * src/components/product/ProductCard.jsx – one product in a grid: image, name, rating, price.
 *
 * WHAT: <ProductCard product={product} /> for one item of GET /api/products.
 *       The image and the name link to the product page (/product/<slug>).
 * WHY:  The same card is used on the home page, the shop page and under "You may also like".
 * USED BY: components/product/ProductGrid.jsx.
 * LATER: branch 14 adds the "Add to cart" button and the wishlist heart on the card.
 */
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { discountPercent, thumb } from '../../utils/format';
import PriceTag from '../common/PriceTag';
import RatingStars from '../common/RatingStars';

export default function ProductCard({ product }) {
  const outOfStock = product.stock <= 0;
  const off = discountPercent(product.price, product.compareAtPrice);
  const link = `/product/${product.slug}`; // slugs are URL-safe, so no encoding is needed

  return (
    <Card asChild className="gap-0 overflow-hidden py-0 transition hover:shadow-md">
      <article>
        <div className="relative aspect-square bg-gray-100">
          {/* tabIndex={-1} + aria-hidden: the image link repeats the name link below, so
            keyboard and screen-reader users only meet ONE link per product */}
          <Link to={link} tabIndex={-1} aria-hidden="true">
            <img
              src={thumb(product.images?.[0]?.url, 400)} // `?.` = no crash when there are no images
              alt=""
              loading="lazy" // the browser downloads images only when they scroll into view
              className="h-full w-full object-cover"
            />
          </Link>
          {off > 0 && (
            <span className="absolute top-2 left-2 rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-white">
              -{off}%
            </span>
          )}
          {outOfStock && (
            <span className="absolute bottom-2 left-2 rounded-full bg-danger px-2 py-0.5 text-xs font-bold text-white">
              Out of stock
            </span>
          )}
          {/* Branch 14: the wishlist heart button goes here (top-right corner). */}
        </div>
        <div className="flex flex-1 flex-col gap-1 p-3 sm:p-4">
          {product.brand && (
            <p className="text-xs tracking-wide text-gray-500 uppercase">{product.brand}</p>
          )}
          {/* line-clamp-2: long names are cut after two lines with "…" so cards stay equal */}
          <h3 className="line-clamp-2 text-sm font-semibold sm:text-base">
            <Link to={link} className="hover:text-primary">
              {product.name}
            </Link>
          </h3>
          <RatingStars value={product.ratingAverage} count={product.ratingCount} size={14} />
          {/* mt-auto pushes the price to the bottom, so prices line up across a row */}
          <div className="mt-auto pt-2">
            <PriceTag price={product.price} compareAtPrice={product.compareAtPrice} />
          </div>
          {/* Branch 14: an "Add to cart" button goes here (disabled when out of stock). */}
        </div>
      </article>
    </Card>
  );
}
