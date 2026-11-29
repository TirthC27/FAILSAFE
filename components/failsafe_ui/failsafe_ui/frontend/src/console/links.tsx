import type { MouseEvent, ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import type { Go, Href, Navigate } from "./types";

export function follow(event: MouseEvent<HTMLAnchorElement>, navigate: () => void) {
  if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigate();
}

export function TextLink({
  page, details, go, href, children,
}: {
  page: string; details?: Omit<Navigate, "type" | "page">;
  go: Go; href: Href; children: ReactNode;
}) {
  return (
    <a className="console-link" href={href(page, details)} onClick={(event) => follow(event, () => go(page, details))}>
      {children}<ArrowUpRight size={14} aria-hidden="true" />
    </a>
  );
}
