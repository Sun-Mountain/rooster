'use client';

import { useRouter } from "next/navigation";
import { signOut } from "@/lib/auth-client";

import { useUserStore } from "@/providers/user-provider";
import { Logout } from '@mui/icons-material';
import Button from "@/components/.ui/Button";

const SignOutBtn = () => {
  const { clearUser } = useUserStore((state) => state);
  const router = useRouter();

  const handleSignOut = async () => {
    signOut();
    clearUser();
    router.push('/sign-in');
  }

  return (
    <Button onClick={handleSignOut} className="w-icon sign-out-btn">
      <Logout /> <span className="hide-for-mobile">Sign Out</span>
    </Button>
  )
}

export default SignOutBtn;