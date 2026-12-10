"use client";

import { useEffect, useState } from "react";
import { useUserStore } from "@/providers/user-provider";
import { useSession } from "@/lib/auth-client";
import { usePathname } from "next/navigation";
import { useWindowSize } from "@/helpers/useWindowSize";
import { UserProps } from "@/lib/props";
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import CartModal from "@/components/modals/Cart";
import Link from "next/link";
import Drawer from "@/components/.ui/Drawer";
import MainNavLinks from "@/components/content/MainNavLinks";
import SignOutButton from "@/components/SignOutBtn";
import AdminBanner from "./AdminBanner";

import { useCartStore } from "@/providers/cart-provider";

const NavBar = () => {
  const { setUser } = useUserStore((state) => state);
  const { items } = useCartStore((state) => state);
  const { width } = useWindowSize();
  const isMobile = width && width <= 768;
  const { data: session } = useSession();
  const user = session?.user as UserProps | undefined;
  const pathname = usePathname();

  const [userRole, setUserRole] = useState<"USER" | "ADMIN" | "SUPER" | undefined>(undefined);
  const [styling, setStyling] = useState<string>("no-user");

  useEffect(() => {
    const storedRole = localStorage.getItem("userRole") as "USER" | "ADMIN" | "SUPER" | undefined | null;

    const recordRole = () => {
      setUserRole(storedRole as "USER" | "ADMIN" | "SUPER" | undefined);
    }

    if (!storedRole && user?.role) {
      localStorage.setItem("userRole", user.role);
      recordRole();
    } else if (storedRole && user?.role && storedRole !== userRole) {
      localStorage.setItem("userRole", user.role);
      recordRole();
    }
  }, [user?.role, userRole]);

  useEffect(() => {
    const setNavbarStyling = () => {
      if (user) {
        setStyling("logged-in");
      } else {
        setStyling("no-user");
      }
    };
    setNavbarStyling();
  }, [user]);

  return (
    <nav id="navbar" className={styling}>
      {user && <AdminBanner userRole={userRole} />}
      <div className="navbar-content-container">
        <div className="navbar-content">
          <div id="logo-container">
            <Link href={!user ? "/" : "/dashboard"} id="logo-link"></Link>
          </div>
          {user ? (
            <div className="logged-in-links">
              {user?.role !== "USER" && pathname.includes("/admin") && (
                <>
                  <div>
                    <Link href="/admin/settings" className="dashboard-link short-mobile-btn show-for-mobile">
                      <SettingsOutlinedIcon /> <span className="hide-for-mobile">Admin Settings</span>
                    </Link>
                  </div>
                </>
              )}
              {!pathname.includes("/admin") && (
                <>
                  <div className="dashboard-actions cart-btn-container">
                      <CartModal /> {items.length > 0 && (
                        <span className="cart-item-count">{items.length}</span>
                      )}
                  </div>
                </>
              )}
              <div>
                <Link href="/profile" className={`dashboard-link short-mobile-btn ${user?.role === "USER" && "show-for-mobile"}`}>
                  <AccountCircleIcon />
                  {user?.role !== "USER" && (
                  <span className="hide-for-mobile">
                    Profile
                  </span>
                  )}
                </Link>
              </div>
              <div>
                <SignOutButton />
              </div>
            </div>
          ) : (
            <>
              {!isMobile && (
                <div className="navbar-links">
                  <MainNavLinks />
                </div>
              )}
              <div className="sign-in-btn-container">
                <Link href="/sign-in" id="sign-in-link">Sign In</Link>
                {isMobile && (
                  <Drawer anchor="top" btnClassName="medium icon main-nav">
                    <MainNavLinks showHomeLink />
                  </Drawer>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default NavBar;