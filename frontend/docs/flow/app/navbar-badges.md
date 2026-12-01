# Cart and wishlist badges – Navbar on every store page

The Navbar shows a heart (wishlist) and a cart icon with a live count bubble for guests and customers; admins see neither. The counts come straight from Redux, so they change the moment any cart or wishlist thunk stores the server's answer. No request is sent by the Navbar itself.

```mermaid
flowchart TD
    A["Any cart or wishlist action stores the server's answer<br/>saveServerCart or saveServerList, or logout reset"] --> B["Navbar.jsx re-renders<br/>useSelector selectors"]
    B --> C["cartCount = selectCartCount<br/>state.cart.itemCount, server-counted units"]
    B --> D["wishCount = selectWishlistCount<br/>state.wishlist.productIds.length"]
    B --> E["user = selectCurrentUser<br/>isAdmin = user.role is ROLES.ADMIN"]
    C --> F{"isAdmin?"}
    D --> F
    E --> F
    F -->|Yes| X0["No cart or wishlist icons<br/>admins cannot shop"]
    F -->|"No, guest or customer"| G["IconBadge to /account/wishlist, Heart, label Wishlist<br/>IconBadge to /cart, ShoppingCart, label Cart"]
    G --> H{"count over 0?"}
    H -->|No| H1["Plain icon link<br/>aria-label = label"]
    H -->|Yes| H2["aria-label = label + count, e.g. Cart 3<br/>bubble span aria-hidden, data-testid cart-badge or wishlist-badge"]
    H2 --> H3{"count over 99?"}
    H3 -->|Yes| H4["Bubble shows 99+"]
    H3 -->|No| H5["Bubble shows count"]
    H1 --> CL["User clicks icon<br/>Link navigates without reload"]
    H4 --> CL
    H5 --> CL
    CL --> PR{"ProtectedRoute<br/>routes/guards.jsx"}
    PR -->|"status checking"| P0["FullPageSpinner"]
    PR -->|"no user"| P1["Navigate /login?redirect=%2Fcart or %2Faccount%2Fwishlist<br/>back here after login"]
    PR -->|"customer"| P2["CartPage or WishlistPage<br/>each re-loads its data on open"]
```

**Files involved:** `src/components/layout/Navbar.jsx` (IconBadge, cartCount, wishCount, isAdmin), `src/store/slices/cartSlice.js` (selectCartCount), `src/store/slices/wishlistSlice.js` (selectWishlistCount), `src/store/slices/authSlice.js` (selectCurrentUser), `src/routes/guards.jsx` (ProtectedRoute), `src/routes/AppRoutes.jsx` (/cart, /account/wishlist), `src/utils/constants.js` (ROLES).
