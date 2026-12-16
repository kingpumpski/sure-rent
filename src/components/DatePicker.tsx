"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";

const MIN_CALENDAR_YEAR = 1900;
const MAX_CALENDAR_YEAR = 2100;
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
type CalendarView = "days" | "months" | "years" | "decades";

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
  const [calendarView, setCalendarView] = useState<CalendarView>("days");
  const [yearRangeStart, setYearRangeStart] = useState(2000);
  const [centuryStart, setCenturyStart] = useState(2000);
  const [error, setError] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const monthLabel = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(visibleMonth);
  const effectiveMin = minToday && today && (!min || today > min) ? today : min;
  const visibleYear = visibleMonth.getUTCFullYear();
  const canNavigateBack = calendarView === "days"
    ? visibleYear > MIN_CALENDAR_YEAR || visibleMonth.getUTCMonth() > 0
    : calendarView === "months"
      ? visibleYear > MIN_CALENDAR_YEAR
      : calendarView === "years"
        ? yearRangeStart > MIN_CALENDAR_YEAR
        : centuryStart > MIN_CALENDAR_YEAR;
  const canNavigateForward = calendarView === "days"
    ? visibleYear < MAX_CALENDAR_YEAR || visibleMonth.getUTCMonth() < 11
    : calendarView === "months"
      ? visibleYear < MAX_CALENDAR_YEAR
      : calendarView === "years"
        ? yearRangeStart + 10 <= MAX_CALENDAR_YEAR
        : centuryStart + 100 <= MAX_CALENDAR_YEAR;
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
    setCalendarView("days");
    setOpen(true);
  }

  function navigateCalendar(amount: number) {
    if (calendarView === "days") {
      setVisibleMonth((current) => new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() + amount, 1)));
    } else if (calendarView === "months") {
      setVisibleMonth((current) => new Date(Date.UTC(current.getUTCFullYear() + amount, current.getUTCMonth(), 1)));
    } else if (calendarView === "years") {
      setYearRangeStart((current) => current + amount * 10);
    } else {
      setCenturyStart((current) => current + amount * 100);
    }
  }

  function openYearPicker() {
    setYearRangeStart(Math.floor(visibleYear / 10) * 10);
    setCalendarView("years");
  }

  function openDecadePicker() {
    setCenturyStart(Math.floor(yearRangeStart / 100) * 100);
    setCalendarView("decades");
  }

  function selectYear(year: number) {
    setVisibleMonth((current) => new Date(Date.UTC(year, current.getUTCMonth(), 1)));
    setCalendarView("months");
  }

  function selectMonth(month: number) {
    setVisibleMonth((current) => new Date(Date.UTC(current.getUTCFullYear(), month, 1)));
    setCalendarView("days");
  }

  function selectDecade(decade: number) {
    setYearRangeStart(decade);
    setCalendarView("years");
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
            <button aria-label="Previous period" disabled={!canNavigateBack} onClick={() => navigateCalendar(-1)} type="button"><ChevronLeft size={17}/></button>
            {calendarView === "days" && <button className="calendar-heading-button" onClick={openYearPicker} type="button">{monthLabel}<ChevronRight size={14}/></button>}
            {calendarView === "months" && <button className="calendar-heading-button" onClick={openYearPicker} type="button">{visibleYear}<ChevronRight size={14}/></button>}
            {calendarView === "years" && <button className="calendar-heading-button" onClick={openDecadePicker} type="button">{yearRangeStart}–{yearRangeStart + 9}<ChevronRight size={14}/></button>}
            {calendarView === "decades" && <strong>{centuryStart}–{centuryStart + 99}</strong>}
            <button aria-label="Next period" disabled={!canNavigateForward} onClick={() => navigateCalendar(1)} type="button"><ChevronRight size={17}/></button>
          </div>
          {calendarView === "days" && <>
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
          </>}
          {calendarView === "months" && <div className="calendar-choice-grid month-choice-grid">
            {MONTHS.map((month, index) => <button className={index === visibleMonth.getUTCMonth() ? "calendar-choice selected" : "calendar-choice"} key={month} onClick={() => selectMonth(index)} type="button">{month.slice(0, 3)}</button>)}
          </div>}
          {calendarView === "years" && <div className="calendar-choice-grid year-choice-grid">
            {Array.from({ length: 10 }, (_, index) => yearRangeStart + index)
              .filter((year) => year >= MIN_CALENDAR_YEAR && year <= MAX_CALENDAR_YEAR)
              .map((year) => <button className={year === visibleYear ? "calendar-choice selected" : "calendar-choice"} key={year} onClick={() => selectYear(year)} type="button">{year}</button>)}
          </div>}
          {calendarView === "decades" && <div className="calendar-choice-grid decade-choice-grid">
            {Array.from({ length: 10 }, (_, index) => centuryStart + index * 10)
              .filter((decade) => decade <= MAX_CALENDAR_YEAR && decade + 9 >= MIN_CALENDAR_YEAR)
              .map((decade) => <button className={Math.floor(visibleYear / 10) * 10 === decade ? "calendar-choice selected" : "calendar-choice"} key={decade} onClick={() => selectDecade(decade)} type="button">{decade}s</button>)}
          </div>}
          <div className="calendar-footer">
            <span>{calendarView === "days" ? "Enter a date or select one" : "Choose a month, year or range"}</span>
            <button disabled={!isAllowed(today)} onClick={() => selectDate(today)} type="button">Today</button>
          </div>
        </div>
      )}
    </div>
  );
}
