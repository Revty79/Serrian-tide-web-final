import Link from "next/link";
import { Notice } from "@/components/notice";

export const metadata = { title: "Create Account" };

export default function RegistrationNotice() {
  return (
    <Notice
      title="Create Your Account"
      message="Registration is temporarily unavailable here. If you already have a Serrian Tide account, you don’t need to register again."
    >
      <Link href="/login" tabIndex={0}>Already have an account? Sign in</Link>
    </Notice>
  );
}
