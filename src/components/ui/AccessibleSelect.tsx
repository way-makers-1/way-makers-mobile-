"use client";

import React, { useState, useRef, useEffect, KeyboardEvent, useId } from "react";
import { cn } from "@/lib/utils/cn";

export interface SelectOption {
  value: string;
  label: string;
}

interface AccessibleSelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  "aria-label": string;
  className?: string;
  disabled?: boolean;
  required?: boolean;
  id?: string;
}

export const AccessibleSelect = React.forwardRef<HTMLDivElement, AccessibleSelectProps>(function AccessibleSelect({
  options,
  value,
  onChange,
  "aria-label": ariaLabel,
  className,
  disabled = false,
  required = false,
  id,
}, forwardedRef) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const listboxRef = useRef<HTMLUListElement>(null);
  const comboboxRef = useRef<HTMLDivElement>(null);
  
  const idBase = useId();
  const listboxId = `${idBase}-listbox`;
  const comboboxId = id || `${idBase}-combobox`;

  const selectedOption = options.find((opt) => opt.value === value);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Scroll active item into view
  useEffect(() => {
    if (isOpen && activeIndex >= 0 && listboxRef.current) {
      const activeEl = listboxRef.current.children[activeIndex] as HTMLElement;
      if (activeEl) {
        activeEl.scrollIntoView({ block: "nearest" });
      }
    }
  }, [activeIndex, isOpen]);

  const toggleDropdown = () => {
    if (disabled) return;
    if (!isOpen) {
      // When opening, focus the selected item or first item
      const selectedIdx = options.findIndex((o) => o.value === value);
      setActiveIndex(selectedIdx >= 0 ? selectedIdx : 0);
    }
    setIsOpen(!isOpen);
  };

  const selectOption = (index: number) => {
    if (disabled) return;
    const opt = options[index];
    if (opt) {
      onChange(opt.value);
    }
    setIsOpen(false);
    comboboxRef.current?.focus();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement | HTMLUListElement>) => {
    if (disabled) return;

    switch (e.key) {
      case "Enter":
      case " ":
        e.preventDefault();
        if (!isOpen) {
          toggleDropdown();
        } else {
          if (activeIndex >= 0 && activeIndex < options.length) {
            selectOption(activeIndex);
          }
        }
        break;
      case "Escape":
        if (isOpen) {
          e.preventDefault();
          setIsOpen(false);
          comboboxRef.current?.focus();
        }
        break;
      case "ArrowDown":
        e.preventDefault();
        if (!isOpen) {
          toggleDropdown();
        } else {
          setActiveIndex((prev) => (prev < options.length - 1 ? prev + 1 : prev));
        }
        break;
      case "ArrowUp":
        e.preventDefault();
        if (!isOpen) {
          toggleDropdown();
        } else {
          setActiveIndex((prev) => (prev > 0 ? prev - 1 : 0));
        }
        break;
      case "Home":
        if (isOpen) {
          e.preventDefault();
          setActiveIndex(0);
        }
        break;
      case "End":
        if (isOpen) {
          e.preventDefault();
          setActiveIndex(options.length - 1);
        }
        break;
      case "Tab":
        if (isOpen) {
          setIsOpen(false);
        }
        break;
      default:
        // Type-ahead functionality
        if (e.key.length === 1) {
          const char = e.key.toLowerCase();
          const matchIdx = options.findIndex((opt, idx) => 
            idx > activeIndex && opt.label.toLowerCase().startsWith(char)
          );
          if (matchIdx >= 0) {
            setActiveIndex(matchIdx);
            if (!isOpen) selectOption(matchIdx);
          } else {
            // wrap around
            const wrapIdx = options.findIndex((opt) => opt.label.toLowerCase().startsWith(char));
            if (wrapIdx >= 0) {
              setActiveIndex(wrapIdx);
              if (!isOpen) selectOption(wrapIdx);
            }
          }
        }
        break;
    }
  };

  const activeOptionId = activeIndex >= 0 ? `${idBase}-opt-${activeIndex}` : undefined;

  return (
    <div className={cn("relative w-full", className)} ref={containerRef}>
      {/* Hidden select to preserve native form submission capabilities */}
      <select
        aria-hidden="true"
        tabIndex={-1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="absolute w-px h-px opacity-0 pointer-events-none"
        required={required}
        disabled={disabled}
      >
        <option value="" disabled>{"-- Select --"}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>

      <div
        role="combobox"
        id={comboboxId}
        tabIndex={disabled ? -1 : 0}
        ref={(node) => {
          (comboboxRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
          if (typeof forwardedRef === 'function') {
            forwardedRef(node);
          } else if (forwardedRef) {
            forwardedRef.current = node;
          }
        }}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listboxId : undefined}
        aria-activedescendant={isOpen ? activeOptionId : undefined}
        aria-label={ariaLabel}
        aria-disabled={disabled}
        className={cn(
          "flex items-center justify-between w-full h-full min-h-[40px] rounded-lg border bg-surface px-3 py-2 text-sm border-surface-border text-ink focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition-shadow text-left cursor-pointer",
          disabled && "opacity-50 cursor-not-allowed",
          !selectedOption && "text-ink-subtle"
        )}
        onClick={toggleDropdown}
        onKeyDown={handleKeyDown}
      >
        <span className="truncate flex-1 pr-2">
          {selectedOption ? selectedOption.label : "-- Select --"}
        </span>
        <svg
          className={cn("w-4 h-4 text-ink-subtle transition-transform flex-shrink-0", isOpen && "rotate-180")}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>

      {isOpen && (
        <ul
          id={listboxId}
          ref={listboxRef}
          role="listbox"
          aria-labelledby={comboboxId}
          className="absolute z-50 w-full mt-1 max-h-60 overflow-y-auto rounded-lg border border-surface-border bg-surface shadow-lg py-1 focus:outline-none"
          tabIndex={-1}
        >
          {options.length === 0 ? (
            <li className="px-3 py-2 text-sm text-ink-subtle italic text-center" role="option" aria-selected="false">
              {"No options available"}
            </li>
          ) : (
            options.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isActive = idx === activeIndex;
              return (
                <li
                  key={opt.value}
                  id={`${idBase}-opt-${idx}`}
                  role="option"
                  // Omit aria-selected if false to avoid reading "not selected" first
                  aria-selected={isSelected ? true : undefined}
                  className={cn(
                    "cursor-pointer px-3 py-2 text-sm truncate select-none transition-colors",
                    isActive ? "bg-brand/10 text-brand font-medium" : "text-ink hover:bg-surface-subtle",
                    isSelected && !isActive && "font-semibold text-ink"
                  )}
                  onClick={(e) => {
                    e.stopPropagation();
                    selectOption(idx);
                  }}
                  onMouseEnter={() => setActiveIndex(idx)}
                >
                  {opt.label}
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
});
