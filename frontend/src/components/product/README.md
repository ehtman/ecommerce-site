# src/components/product/

Pieces that show products. They know what a product looks like (`name`, `slug`, `price`, `images`, `stock`, `ratingAverage`…), so they are not in `common/`.

| File                | Exports                                                                                                                                                                   | Used by                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `ProductCard.jsx`   | `ProductCard` (image, brand, name link, rating, price, sale and out-of-stock badges); branch 14: wishlist heart (`aria-pressed`) and "Add to cart" (1 item)               | `ProductGrid`                                  |
| `ProductGrid.jsx`   | `ProductGrid` (responsive grid; skeleton cards while `loading`; `withSidebar` for 3 columns)                                                                              | HomePage, ShopPage, ProductDetailPage          |
| `FilterSidebar.jsx` | `FilterSidebar` (category tree, debounced price range, rating, brand, in stock, clear) – reads/writes URL params only                                                     | ShopPage (column on desktop, drawer on phones) |
| `ReviewSection.jsx` | `ReviewSection({ product, onRatingChange })`: summary, paginated list, side box driven by the server's eligibility answer (form / reason / own review with Edit + Delete) | `ProductDetailPage` (branch 16)                |

Concept: [17 – Accessible custom inputs and server eligibility](../../../docs/concepts/17-accessible-inputs-and-server-eligibility.md). Module guide: [16 – Reviews](../../../docs/modules/16-reviews.md).
