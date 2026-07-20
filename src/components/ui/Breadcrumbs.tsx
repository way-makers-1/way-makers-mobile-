"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/components/providers/I18nProvider";
import { ChevronLeftIcon } from "@/components/ui/Icon";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
}

export function Breadcrumbs({ items }: BreadcrumbsProps) {
  const { t } = useI18n();
  const pathname = usePathname();

  if (pathname === "/" || !items || items.length === 0) return null;

  return (
    <nav aria-label={t("a11y.breadcrumb") || "Breadcrumb"} className="mb-2">
      <ol className="flex flex-wrap items-center gap-1.5 text-xs text-ink-subtle">
        <li>
          <Link
            href="/"
            className="hover:text-ink hover:underline focus:outline-none focus-visible:ring-1 focus-visible:ring-brand rounded px-1 py-0.5"
          >
            {t("nav.home") || "Home"}
          </Link>
        </li>

        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <li key={index} className="flex items-center gap-1.5">
              <span className="rtl:rotate-0 ltr:rotate-180" aria-hidden="true">
                <ChevronLeftIcon size={12} className="text-ink-subtle/70" />
              </span>
              {isLast || !item.href ? (
                <span
                  aria-current="page"
                  className="font-medium text-ink truncate max-w-[180px] sm:max-w-xs"
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  href={item.href}
                  className="hover:text-ink hover:underline focus:outline-none focus-visible:ring-1 focus-visible:ring-brand rounded px-1 py-0.5 truncate max-w-[180px] sm:max-w-xs"
                >
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
