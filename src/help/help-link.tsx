"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useHint } from "./use-hint";

type HelpLinkProps = {
  href: string;
  hint: string;
  children: ReactNode;
  className?: string;
};

export function HelpLink({ href, hint, children, className }: HelpLinkProps) {
  const { triggerProps, description } = useHint(hint);

  return (
    <>
      <Link href={href} tabIndex={0} className={className} {...triggerProps}>
        {children}
      </Link>
      {description}
    </>
  );
}
