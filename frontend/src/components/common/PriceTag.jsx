/**
 * src/components/common/PriceTag.jsx – a price, plus the old price and "-20%" when on sale.
 *
 * WHAT: <PriceTag price={2400} compareAtPrice={3000} />  →  Rs 2,400  ~~Rs 3,000~~  -20%
 * WHY:  Prices appear on cards, the product page and (later) cart, checkout and orders.
 *       One component = the same format everywhere (BR-01: whole rupees, "Rs 1,200").
 * USED BY: components/product/ProductCard.jsx, pages/public/ProductDetailPage.jsx.
 */
import { discountPercent, formatPrice } from '../../utils/format';

export default function PriceTag({ price, compareAtPrice, large = false }) {
  const off = discountPercent(price, compareAtPrice); // 0 = not on sale
  return (
    <div className="flex flex-wrap items-baseline gap-2">
      <span className={`${large ? 'text-3xl' : 'text-lg'} font-bold text-gray-900`}>
        {formatPrice(price)}
      </span>
      {off > 0 && (
        // <> … </> is a FRAGMENT: it groups two elements without adding an extra <div>
        <>
          {/* <s> = "no longer correct" text (the old price), drawn with a line through it */}
          <s className="text-sm text-gray-400">{formatPrice(compareAtPrice)}</s>
          <span className="text-sm font-semibold text-danger">-{off}%</span>
        </>
      )}
    </div>
  );
}
