"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";

function parseIsoDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return date.toISOString().slice(0, 10) === value ? date : null;
}

function parseManualDate(value: string) {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const isoDate = parseIsoDate(trimmed);
    return isoDate ? trimmed : null;
  }
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (!match) return null;
  const date = new Date(Date.UTC(Number(match[3]), Number(match[2]) - 1, Number(match[1])));
  return date.getUTCFullYear() === Number(match[3]) &&
    date.getUTCMonth() === Number(match[2]) - 1 &&
    date.getUTCDate() === Number(match[1])
    ? date.toISOString().slice(0, 10)
    : null;
}

function displayDate(value: string) {
  const date = parseIsoDate(value);
  return date
    ? `${String(date.getUTCDate()).padStart(2, "0")}/${String(date.getUTCMonth() + 1).padStart(2, "0")}/${date.getUTCFullYear()}`
    : "";
}

function monthStart(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

export function DatePicker({
  value,
  onChange,
  min,
  minToday = false,
  max,
  required = false,
  ariaLabel = "Date",
}: {
  value: string;
  onChange: (value: string) => void;
  min?: string;
  minToday?: boolean;
  max?: string;
  required?: boolean;
  ariaLabel?: string;
}) {
  const [draftState, setDraftState] = useState(() => ({ value, draft: displayDate(value) }));
  const draft = draftState.value === value ? draftState.draft : displayDate(value);
  const [open, setOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => monthStart(parseIsoDate(value) ?? new Date(Date.UTC(2000, 0, 1))));
  const [today, setToday] = useState("");
  const [error, setError] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const monthLabel = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(visibleMonth);
  const effectiveMin = minToday && today && (!min || today > min) ? today : min;
  const days = useMemo(() => {
    const year = visibleMonth.getUTCFullYear();
    const month = visibleMonth.getUTCMonth();
    const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const previousMonthDays = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return Array.from({ length: 42 }, (_, index) => {
      const dayNumber = index - firstWeekday + 1;
      const date = new Date(Date.UTC(year, month, dayNumber));
      const iso = date.toISOString().slice(0, 10);
      return {
        date,
        iso,
        day: dayNumber < 1 ? previousMonthDays + dayNumber : dayNumber > daysInMonth ? dayNumber - daysInMonth : dayNumber,
        inMonth: dayNumber >= 1 && dayNumber <= daysInMonth,
      };
    });
  }, [visibleMonth]);

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  function isAllowed(date: string) {
    return (!effectiveMin || date >= effectiveMin) && (!max || date <= max);
  }

  function openCalendar() {
    setVisibleMonth(monthStart(parseIsoDate(value) ?? new Date()));
    setToday(new Date().toISOString().slice(0, 10));
    setOpen(true);
  }

  function updateText(nextDraft: string) {
    setDraftState({ value, draft: nextDraft });
    if (!nextDraft.trim()) {
      setError("");
      inputRef.current?.setCustomValidity("");
      onChange("");
      return;
    }
    const parsed = parseManualDate(nextDraft);
    if (!parsed) {
      const message = "Enter a valid date as DD/MM/YYYY or YYYY-MM-DD.";
      setError(message);
      inputRef.current?.setCustomValidity(message);
      return;
    }
    if (!isAllowed(parsed)) {
      const message = "Choose a date within the allowed range.";
      setError(message);
      inputRef.current?.setCustomValidity(message);
      return;
    }
    setError("");
    inputRef.current?.setCustomValidity("");
    onChange(parsed);
  }

  function selectDate(date: string) {
    if (!isAllowed(date)) return;
    onChange(date);
    setDraftState({ value: date, draft: displayDate(date) });
    setError("");
    inputRef.current?.setCustomValidity("");
    setOpen(false);
  }

  function changeMonth(amount: number) {
    setVisibleMonth((current) => new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() + amount, 1)));
  }

  return (
    <div className="date-picker" ref={rootRef}>
      <div className="date-picker-control">
        <input
          aria-describedby={error ? errorId : undefined}
          aria-label={ariaLabel}
          aria-invalid={Boolean(error)}
          autoComplete="off"
          inputMode="numeric"
          onChange={(event) => updateText(event.target.value)}
          onClick={openCalendar}
          onFocus={openCalendar}
          placeholder="DD/MM/YYYY"
          ref={inputRef}
          required={required}
          type="text"
          value={draft}
        />
        <button aria-label={`Open ${ariaLabel.toLowerCase()} calendar`} className="date-picker-toggle" onClick={openCalendar} type="button">
          <CalendarDays size={17} aria-hidden="true"/>
        </button>
      </div>
      {error && <span className="date-picker-error" id={errorId} role="alert">{error}</span>}
      {open && (
        <div className="calendar-popover" role="dialog" aria-label={`${ariaLabel} calendar`}>
          <div className="calendar-header">
            <button aria-label="Previous month" onClick={() => changeMonth(-1)} type="button"><ChevronLeft size={17}/></button>
            <strong>{monthLabel}</strong>
            <button aria-label="Next month" onClick={() => changeMonth(1)} type="button"><ChevronRight size={17}/></button>
          </div>
          <div className="calendar-grid calendar-weekdays" aria-hidden="true">
            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => <span key={day}>{day}</span>)}
          </div>
          <div className="calendar-grid">
            {days.map(({ day, iso, inMonth }) => {
              const disabled = !isAllowed(iso);
              return (
                <button
                  aria-label={new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`))}
                  aria-pressed={iso === value}
                  className={`calendar-day${inMonth ? "" : " outside-month"}${iso === value ? " selected" : ""}${iso === today ? " today" : ""}`}
                  disabled={disabled}
                  key={iso}
                  onClick={() => selectDate(iso)}
                  type="button"
                >
                  {day}
                </button>
              );
            })}
          </div>
          <div className="calendar-footer">
            <span>Enter a date or select one</span>
            <button disabled={!isAllowed(today)} onClick={() => selectDate(today)} type="button">Today</button>
          </div>
        </div>
      )}
    </div>
  );
}
