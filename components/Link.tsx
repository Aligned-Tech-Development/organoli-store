"use client";

import NextLink from "next/link";
import { useState, type ComponentProps } from "react";

/**
 * Next's Link, but a page is loaded ahead only once the pointer is on its link. By default every
 * link on screen is, which was over half of all requests and pushed the cPanel plan past its
 * limits (508 errors). Use this instead of next/link everywhere.
 */
export default function Link({ onMouseEnter, ...props }: ComponentProps<typeof NextLink>) {
  const [hovered, setHovered] = useState(false);
  return (
    <NextLink
      prefetch={hovered ? null : false}
      {...props}
      onMouseEnter={(e) => {
        setHovered(true);
        onMouseEnter?.(e);
      }}
    />
  );
}
