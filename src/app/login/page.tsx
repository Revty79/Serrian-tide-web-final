import Link from "next/link";
import { Notice } from "@/components/notice";

export const metadata = { title: "Sign in" };

export default function LoginNotice() {
  return (
    <Notice
      title="Enter the Realms"
      message="Sign-in is temporarily unavailable on this version of Serrian Tide. Your existing account is unchanged."
    >
      <Link href="/forgot-password" tabIndex={0}>Forgot your password?</Link>
      <div>New to Serrian Tide? <Link href="/register" tabIndex={0}>Create Account</Link></div>
    </Notice>
  );
}
