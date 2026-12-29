import Link from "next/link";
import { Notice } from "@/components/notice";

export const metadata = { title: "Forgot your password?" };

export default function RecoveryNotice() {
  return (
    <Notice
      title="Forgot your password?"
      message="Password recovery is temporarily unavailable on this version of Serrian Tide. Keep your recovery codes private."
    >
      <Link href="/login" tabIndex={0}>Return to sign in</Link>
    </Notice>
  );
}
