"use client";

import React, { useRef, KeyboardEvent, HTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

interface AccessibleListProps extends HTMLAttributes<HTMLUListElement> {
  children: React.ReactNode;
  className?: string;
}

export function AccessibleList({ children, className, ...props }: AccessibleListProps) {
  const listRef = useRef<HTMLUListElement>(null);

  const handleKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    if (!listRef.current) return;

    // Get all focusable elements within the list (assuming they are buttons or links)
    const focusableElements = Array.from(
      listRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter(el => {
      // Ensure the element is actually a direct child logic if needed, 
      // but usually any focusable inside the listitem works.
      return true;
    });

    if (focusableElements.length === 0) return;

    const activeElement = document.activeElement as HTMLElement;
    const currentIndex = focusableElements.indexOf(activeElement);

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (currentIndex < focusableElements.length - 1) {
          focusableElements[currentIndex + 1].focus();
        } else if (currentIndex === -1) {
          focusableElements[0].focus();
        }
        break;
      case "ArrowUp":
        e.preventDefault();
        if (currentIndex > 0) {
          focusableElements[currentIndex - 1].focus();
        } else if (currentIndex === -1) {
          focusableElements[focusableElements.length - 1].focus();
        }
        break;
      case "Home":
        e.preventDefault();
        focusableElements[0].focus();
        break;
      case "End":
        e.preventDefault();
        focusableElements[focusableElements.length - 1].focus();
        break;
    }
  };

  return (
    <ul
      ref={listRef}
      role="list"
      className={cn("flex flex-col", className)}
      onKeyDown={handleKeyDown}
      {...props}
    >
      {children}
    </ul>
  );
}

interface AccessibleListItemProps extends HTMLAttributes<HTMLLIElement> {
  children: React.ReactNode;
  className?: string;
}

export function AccessibleListItem({ children, className, ...props }: AccessibleListItemProps) {
  return (
    <li role="listitem" className={cn("outline-none", className)} {...props}>
      {children}
    </li>
  );
}
