"use client";

import Link from "next/link";
import { useSyncExternalStore, type ReactNode } from "react";
import { useHint } from "./use-hint";

type HelpLinkProps = {
  href: string;
  hint: string;
  children: ReactNode;
  className?: string;
};

const subscribe = () => () => {};

export function HelpLink({ href, hint, children, className }: HelpLinkProps) {
  const { triggerProps, description } = useHint(hint);
  const interactive = useSyncExternalStore(subscribe, () => true, () => false);

  return (
    <>
      <Link href={href} tabIndex={0} className={className} data-interactive={interactive} {...triggerProps}>
        {children}
      </Link>
      {description}
    </>
  );
}
