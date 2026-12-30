# src/components/product/

Pieces that show products. They know what a product looks like (`name`, `slug`, `price`, `images`, `stock`, `ratingAverage`…), so they are not in `common/`.

| File                | Exports                                                                                                                                                                           | Used by                                        |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `ProductCard.jsx`   | `ProductCard` (image, brand, name link, rating, price, sale and out-of-stock badges); wishlist heart, "Add to cart" and "Buy now" (1 item)                                        | `ProductGrid`                                  |
| `ProductGrid.jsx`   | `ProductGrid` (responsive grid; skeleton cards while `loading`; `withSidebar` for 3 columns)                                                                                      | HomePage, ShopPage, ProductDetailPage          |
| `FilterSidebar.jsx` | `FilterSidebar` (category tree, debounced price range, rating, brand, in stock, clear) – reads/writes URL params only                                                             | ShopPage (column on desktop, drawer on phones) |
| `ReviewSection.jsx` | `ReviewSection({ product, onRatingChange })`: customer rating summary and paginated verified reviews, separately disclosed sample previews, side box driven by server eligibility | `ProductDetailPage` (branch 16)                |

Concept: [17 – Accessible custom inputs and server eligibility](../../../docs/concepts/17-accessible-inputs-and-server-eligibility.md). Module guide: [16 – Reviews](../../../docs/modules/16-reviews.md).
