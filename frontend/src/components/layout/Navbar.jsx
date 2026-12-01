/**
 * src/components/layout/Navbar.jsx – the top bar on every store page.
 *
 * WHAT: Logo, "Shop" link (branch 13), account menu (or Login/Register for guests) and a
 *       mobile menu drawer.
 * WHY:  It reacts to WHO is logged in: it reads the user from the Redux store with
 *       useSelector, so it re-renders by itself the moment someone logs in or out.
 * USED BY: layouts/MainLayout.jsx.
 * LATER BRANCHES ADD: cart/wishlist icons with counts (14). (The product search box lives on
 *       the shop page, pages/public/ShopPage.jsx, not in the Navbar.)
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
import { LogOut, Menu, User, X, LayoutDashboard } from 'lucide-react';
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

// One look for every link in the mobile drawer
const drawerLink = 'block rounded-md px-3 py-2 hover:bg-muted';

export default function Navbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser); // null when logged out
  const mobileOpen = useSelector(selectMobileMenuOpen);
  const [accountOpen, setAccountOpen] = useState(false);

  const isAdmin = user?.role === ROLES.ADMIN; // `?.` = "optional chaining": no crash when user is null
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

        <div className="ml-auto flex items-center gap-1">
          {user ? (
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
                <DropdownMenuItem variant="destructive" onSelect={handleLogout}>
                  <LogOut aria-hidden="true" /> Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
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
          )}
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
            <Separator className="my-3" />
            {user ? (
              <>
                <Link
                  to={isAdmin ? '/admin' : '/account/profile'}
                  onClick={closeMobile}
                  className={drawerLink}
                >
                  {isAdmin ? 'Admin panel' : 'My account'}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className={cn(drawerLink, 'w-full text-left text-danger')}
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={closeMobile} className={drawerLink}>
                  Login
                </Link>
                <Link to="/register" onClick={closeMobile} className={drawerLink}>
                  Register
                </Link>
              </>
            )}
          </nav>
        </SheetContent>
      </Sheet>
    </header>
  );
}
