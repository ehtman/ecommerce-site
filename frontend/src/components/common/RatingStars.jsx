/**
 * src/components/common/RatingStars.jsx – five stars showing an average rating (DISPLAY only).
 *
 * WHAT: <RatingStars value={4.3} count={12} />  →  ★★★★☆ (12)
 * WHY:  Ratings appear on every product card and on the product page.
 * A11Y: Five star icons mean nothing to a screen reader, so the group gets ONE label,
 *       "Rated 4.3 out of 5" (role="img" turns the label into the group's text alternative).
 * USED BY: components/product/ProductCard.jsx, pages/public/ProductDetailPage.jsx.
 * LATER: branch 16 (reviews) adds an INPUT mode (clickable stars) for the review form.
 */
import { Star } from 'lucide-react';

const STARS = [1, 2, 3, 4, 5];

export default function RatingStars({ value = 0, count, size = 16 }) {
  // 4.3 → 4 filled stars, 4.6 → 5. Half stars would need a second icon; whole ones are enough.
  const rounded = Math.round(value);
  return (
    <div className="flex items-center gap-1">
      <div className="flex" role="img" aria-label={`Rated ${value} out of 5`}>
        {STARS.map((n) => (
          <Star
            key={n}
            size={size}
            aria-hidden="true"
            className={n <= rounded ? 'fill-accent text-accent' : 'text-gray-300'}
          />
        ))}
      </div>
      {/* count is optional; `!== undefined` so that a count of 0 still shows "(0)" */}
      {count !== undefined && <span className="text-xs text-gray-500">({count})</span>}
    </div>
  );
}
