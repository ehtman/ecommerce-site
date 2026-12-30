/**
 * src/components/layout/Navbar.jsx – the top bar on every store page.
 *
 * WHAT: Logo, "Shop" link (branch 13), account menu (or Login/Register for guests) and a
 *       mobile menu drawer.
 * WHY:  It reacts to WHO is logged in: it reads the user from the Redux store with
 *       useSelector, so it re-renders by itself the moment someone logs in or out.
 * USED BY: layouts/MainLayout.jsx.
 * BRANCH 14: cart and wishlist icons with live counts (badges) for guests and customers.
 *       (The product search box lives on the shop page, pages/public/ShopPage.jsx, not here.)
 * BRANCH 15: "My orders" links (account menu + mobile drawer, customers only).
 *
 * UI: shadcn/ui DropdownMenu (account menu) and Sheet (mobile drawer), both on Radix:
 *     keyboard support, focus handling and aria-expanded come for free.
 *
 * FIRST HOOKS FROM LIBRARIES:
 *  - useSelector(fn): read a value from the Redux store (and re-render when it changes)
 *  - useDispatch():   get the `dispatch` function to send actions to the store
 *  - useNavigate():   get a function that changes the page in code: navigate('/')
 *  - <Link to="/x">:  like <a href>, but switches pages WITHOUT reloading the browser
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Heart, LogOut, Menu, ShoppingCart, User, X, LayoutDashboard, Package } from 'lucide-react';
import { Button as UIButton, buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { cn } from 'cn';
import { logoutUser, selectCurrentUser } from '../../store/slices/authSlice';
import { selectMobileMenuOpen, setMobileMenu } from '../../store/slices/uiSlice';
import { ROLES } from '../../utils/constants';
import { selectCartCount } from '../../store/slices/cartSlice';
import { selectWishlistCount } from '../../store/slices/wishlistSlice';
import { Badge } from '@/components/ui/badge';
import { CUSTOMER_ACCOUNTS_ENABLED } from '../../config/features';

// One look for every link in the mobile drawer
const drawerLink = 'block rounded-md px-3 py-2 hover:bg-muted';

/**
 * Branch 14: an icon link with a small number bubble (a shadcn Badge) in its corner.
 * The count comes straight from Redux, so the badge updates by itself the moment the server
 * answers an add/remove. The visible number is hidden from screen readers (aria-hidden)
 * because the link's aria-label already says it: "Cart (3)".
 */
function IconBadge({ to, icon: Icon, count, label }) {
  return (
    <Link
      to={to}
      aria-label={count > 0 ? `${label} (${count})` : label}
      className={cn(
        buttonVariants({ variant: 'ghost', size: 'icon-lg' }),
        'relative text-gray-700',
      )}
    >
      <Icon className="size-[22px]" aria-hidden="true" />
      {count > 0 && (
        <Badge
          aria-hidden="true"
          data-testid={`${label.toLowerCase()}-badge`}
          className="absolute -top-0.5 -right-0.5 h-5 min-w-5 px-1 text-[11px] font-bold"
        >
          {/* A huge number would not fit in the bubble */}
          {count > 99 ? '99+' : count}
        </Badge>
      )}
    </Link>
  );
}

export default function Navbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser); // null when logged out
  const mobileOpen = useSelector(selectMobileMenuOpen);
  const cartCount = useSelector(selectCartCount); // branch 14: units in the cart (server-counted)
  const wishCount = useSelector(selectWishlistCount); // branch 14: saved products
  const [accountOpen, setAccountOpen] = useState(false);

  const isAdmin = user?.role === ROLES.ADMIN; // `?.` = "optional chaining": no crash when user is null
  const showAccountMenu = Boolean(user && (isAdmin || CUSTOMER_ACCOUNTS_ENABLED));
  const closeMobile = () => dispatch(setMobileMenu(false));

  const handleLogout = async () => {
    setAccountOpen(false);
    closeMobile();
    await dispatch(logoutUser()); // wait until the token is gone…
    navigate('/'); // …then go to the home page
  };

  return (
    <header className="sticky top-0 z-40 border-b bg-white">
      <div className="container-page flex h-16 items-center gap-3">
        {/* Burger button: only on small screens (md:hidden = hidden from 768px up) */}
        <UIButton
          variant="ghost"
          size="icon"
          className="md:hidden"
          aria-label="Open menu"
          onClick={() => dispatch(setMobileMenu(true))}
        >
          <Menu className="size-5" />
        </UIButton>
        <Link to="/" className="text-xl font-bold text-primary">
          ShopEase
        </Link>
        {/* Branch 13: the catalog (hidden on phones: it is in the drawer) */}
        <Link
          to="/shop"
          className={cn(buttonVariants({ variant: 'ghost' }), 'hidden md:inline-flex')}
        >
          Shop
        </Link>
        <Link
          to="/about"
          className={cn(buttonVariants({ variant: 'ghost' }), 'hidden lg:inline-flex')}
        >
          About
        </Link>
        <Link
          to="/contact"
          className={cn(buttonVariants({ variant: 'ghost' }), 'hidden lg:inline-flex')}
        >
          Contact
        </Link>

        <div className="ml-auto flex items-center gap-1">
          {/* Branch 14: admins cannot shop, so they get no cart or wishlist. */}
          {!isAdmin && (
            <>
              {CUSTOMER_ACCOUNTS_ENABLED && (
                <IconBadge
                  to="/account/wishlist"
                  icon={Heart}
                  count={wishCount}
                  label="Wishlist"
                />
              )}
              <IconBadge to="/cart" icon={ShoppingCart} count={cartCount} label="Cart" />
            </>
          )}
          {showAccountMenu ? (
            // modal={false}: the rest of the page stays clickable while the menu is open
            <DropdownMenu open={accountOpen} onOpenChange={setAccountOpen} modal={false}>
              <DropdownMenuTrigger asChild>
                <UIButton variant="ghost" className="gap-1 px-2.5">
                  <User className="size-5" aria-hidden="true" />
                  <span className="max-w-28 truncate">{user.name}</span>
                </UIButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                {isAdmin ? (
                  <DropdownMenuItem asChild>
                    <Link to="/admin">
                      <LayoutDashboard aria-hidden="true" /> Admin panel
                    </Link>
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem asChild>
                    <Link to="/account/profile">
                      <User aria-hidden="true" /> My account
                    </Link>
                  </DropdownMenuItem>
                )}
                {/* Branch 15: customers jump straight to their orders */}
                {!isAdmin && CUSTOMER_ACCOUNTS_ENABLED && (
                  <DropdownMenuItem asChild>
                    <Link to="/account/orders">
                      <Package aria-hidden="true" /> My orders
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem variant="destructive" onSelect={handleLogout}>
                  <LogOut aria-hidden="true" /> Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : !user && CUSTOMER_ACCOUNTS_ENABLED ? (
            <div className="hidden items-center gap-1 sm:flex">
              <Link to="/login" className={buttonVariants({ variant: 'ghost' })}>
                Login
              </Link>
              <Link
                to="/register"
                className={cn(buttonVariants(), 'font-semibold hover:bg-primary-hover')}
              >
                Register
              </Link>
            </div>
          ) : null}
        </div>
      </div>

      {/* Mobile menu drawer: a shadcn Sheet sliding in from the left */}
      <Sheet open={mobileOpen} onOpenChange={(open) => dispatch(setMobileMenu(open))}>
        <SheetContent
          side="left"
          showCloseButton={false}
          aria-describedby={undefined}
          className="w-72 max-w-[85%] gap-0 overflow-y-auto bg-white p-4 md:hidden"
        >
          <nav aria-label="Mobile menu">
            <div className="mb-4 flex items-center justify-between">
              <SheetTitle className="text-lg font-bold text-primary">ShopEase</SheetTitle>
              <UIButton variant="ghost" size="icon" onClick={closeMobile} aria-label="Close menu">
                <X className="size-5" />
              </UIButton>
            </div>
            <Link to="/" onClick={closeMobile} className={cn(drawerLink, 'font-medium')}>
              Home
            </Link>
            <Link to="/shop" onClick={closeMobile} className={cn(drawerLink, 'font-medium')}>
              Shop
            </Link>
            <Link to="/about" onClick={closeMobile} className={cn(drawerLink, 'font-medium')}>
              About us
            </Link>
            <Link to="/contact" onClick={closeMobile} className={cn(drawerLink, 'font-medium')}>
              Contact us
            </Link>
            <Separator className="my-3" />
            {showAccountMenu ? (
              <>
                <Link
                  to={isAdmin ? '/admin' : '/account/profile'}
                  onClick={closeMobile}
                  className={drawerLink}
                >
                  {isAdmin ? 'Admin panel' : 'My account'}
                </Link>
                {!isAdmin && (
                  <Link to="/account/orders" onClick={closeMobile} className={drawerLink}>
                    My orders
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className={cn(drawerLink, 'w-full text-left text-danger')}
                >
                  Logout
                </button>
              </>
            ) : !user && CUSTOMER_ACCOUNTS_ENABLED ? (
              <>
                <Link to="/login" onClick={closeMobile} className={drawerLink}>
                  Login
                </Link>
                <Link to="/register" onClick={closeMobile} className={drawerLink}>
                  Register
                </Link>
              </>
            ) : null}
          </nav>
        </SheetContent>
      </Sheet>
    </header>
  );
}
