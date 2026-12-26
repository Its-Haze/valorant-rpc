"use client";

import Image from "next/image";
import Link from "next/link";

// Leads to the front page. A link to the page you're already on doesn't scroll up by itself, so this does.
export function BrandLink({ priority = false }: { priority?: boolean }) {
  return (
    <Link
      href="/"
      className="brand"
      onClick={(e) => {
        const newTab = e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;
        if (newTab || location.pathname !== "/" || location.hash) return;
        e.preventDefault();
        scrollTo({ top: 0 });
      }}
    >
      <Image src="/art/mark.png" alt="" width={32} height={32} priority={priority} />
      Valorant RPC
    </Link>
  );
}
