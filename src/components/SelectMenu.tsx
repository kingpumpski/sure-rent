"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export type SelectOption = { value: string; label: string };

export function SelectMenu({
  value,
  options,
  onChange,
  ariaLabel,
  placeholder,
  className = "",
}: {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  ariaLabel: string;
  placeholder?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selected = options.find((option) => option.value === value);

  function openAt(index: number) {
    setOpen(true);
    requestAnimationFrame(() => optionRefs.current[index]?.focus());
  }

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div className={`select-menu ${className}`} ref={containerRef}>
      <button
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="select-menu-trigger"
        onClick={() => setOpen((isOpen) => !isOpen)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            const selectedIndex = options.findIndex((option) => option.value === value);
            const index = selectedIndex < 0
              ? event.key === "ArrowDown" ? 0 : options.length - 1
              : selectedIndex;
            openAt(index);
          }
        }}
        ref={triggerRef}
        type="button"
      >
        <span>{selected?.label ?? placeholder ?? "Choose"}</span>
        <ChevronDown size={14} aria-hidden="true"/>
      </button>
      {open && (
        <div className="select-menu-popover" role="listbox" aria-label={ariaLabel}>
          {options.map((option, index) => (
            <button
              aria-selected={option.value === value}
              className={option.value === value ? "select-menu-option selected" : "select-menu-option"}
              key={option.value}
              onClick={() => {
                onChange(option.value);
                setOpen(false);
                triggerRef.current?.focus();
              }}
              onKeyDown={(event) => {
                if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "Home" && event.key !== "End") return;
                event.preventDefault();
                const nextIndex = event.key === "Home"
                  ? 0
                  : event.key === "End"
                    ? options.length - 1
                    : Math.min(options.length - 1, Math.max(0, index + (event.key === "ArrowDown" ? 1 : -1)));
                optionRefs.current[nextIndex]?.focus();
              }}
              ref={(element) => { optionRefs.current[index] = element; }}
              role="option"
              type="button"
            >
              <span>{option.label}</span>
              {option.value === value && <Check size={15} aria-hidden="true"/>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
