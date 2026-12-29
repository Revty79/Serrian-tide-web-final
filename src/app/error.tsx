"use client";

import { Notice } from "@/components/notice";

export default function PageError({ retry }: { retry: () => void }) {
  return (
    <Notice title="This page couldn’t load" message="Try again or return to the beginning.">
      <button type="button" onClick={retry}>Try again</button>
    </Notice>
  );
}
