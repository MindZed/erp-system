"use client";

import React, { useState } from "react";
import { RangeCalendar, DateField, DateRangePicker } from "@heroui/react";
import { parseDate, CalendarDate } from "@internationalized/date";

interface HeroDateRangePickerProps {
  startName: string;
  endName: string;
  label?: string;
  defaultStart?: string | null;
  defaultEnd?: string | null;
  minValue?: string | null;
  maxValue?: string | null;
  isRequired?: boolean;
  className?: string;
  helperText?: string;
}

export default function HeroDateRangePicker({
  startName,
  endName,
  label,
  defaultStart,
  defaultEnd,
  minValue,
  maxValue,
  isRequired,
  className = "",
  helperText,
}: HeroDateRangePickerProps) {
  let parsedDefault: { start: CalendarDate; end: CalendarDate } | undefined = undefined;
  if (defaultStart && defaultEnd) {
    try {
      const s = defaultStart.slice(0, 10);
      const e = defaultEnd.slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(s) && /^\d{4}-\d{2}-\d{2}$/.test(e)) {
        parsedDefault = { start: parseDate(s), end: parseDate(e) };
      }
    } catch {
      // ignore
    }
  }

  const [range, setRange] = useState<{ start: CalendarDate | null; end: CalendarDate | null } | null>(
    parsedDefault || null
  );

  let parsedMin: CalendarDate | undefined = undefined;
  if (minValue) {
    try {
      const m = minValue.slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(m)) parsedMin = parseDate(m);
    } catch {}
  }

  let parsedMax: CalendarDate | undefined = undefined;
  if (maxValue) {
    try {
      const m = maxValue.slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(m)) parsedMax = parseDate(m);
    } catch {}
  }

  const startValue = range?.start ? range.start.toString() : defaultStart?.slice(0, 10) || "";
  const endValue = range?.end ? range.end.toString() : defaultEnd?.slice(0, 10) || "";

  return (
    <div className={`relative group ${className}`}>
      {label && (
        <label className="block text-[10px] font-black uppercase text-white/40 tracking-widest mb-2 group-focus-within:text-red-500 transition-colors">
          {label} {isRequired && <span className="text-red-500">*</span>}
        </label>
      )}

      {/* Hidden inputs to guarantee standard HTML / Next.js Server Action form submission */}
      <input type="hidden" name={startName} value={startValue} />
      <input type="hidden" name={endName} value={endValue} />

      <DateRangePicker
        startName={`${startName}_display`}
        endName={`${endName}_display`}
        defaultValue={parsedDefault}
        minValue={parsedMin}
        maxValue={parsedMax}
        isRequired={isRequired}
        onChange={(val: any) => {
          if (val && val.start && val.end) {
            setRange({ start: val.start, end: val.end });
          } else if (val && val.start) {
            setRange({ start: val.start, end: null });
          } else {
            setRange(null);
          }
        }}
        className="w-full"
      >
        <DateField.Group
          className="mt-1 w-full bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl py-3.5 px-5 text-sm text-white font-bold hover:border-white/20 focus-within:border-red-500 focus-within:bg-white/5 focus-within:shadow-[0_0_15px_rgba(239,68,68,0.2)] transition-all flex items-center justify-between"
        >
          <div className="flex items-center gap-2 flex-wrap">
            <DateField.Input slot="start" className="flex items-center gap-0.5">
              {(segment) => (
                <DateField.Segment
                  segment={segment}
                  className="text-white focus:bg-red-600/40 focus:text-white rounded px-0.5 outline-none font-mono"
                />
              )}
            </DateField.Input>
            <span className="text-red-500 font-bold select-none text-xs">→</span>
            <DateField.Input slot="end" className="flex items-center gap-0.5">
              {(segment) => (
                <DateField.Segment
                  segment={segment}
                  className="text-white focus:bg-red-600/40 focus:text-white rounded px-0.5 outline-none font-mono"
                />
              )}
            </DateField.Input>
          </div>
          <DateField.Suffix>
            <DateRangePicker.Trigger className="text-white/40 hover:text-red-400 focus:text-red-400 transition-colors p-1 cursor-pointer flex items-center justify-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-5 h-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6.75 3v2.25M17.25 3v2.253M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 9v7.5"
                />
              </svg>
            </DateRangePicker.Trigger>
          </DateField.Suffix>
        </DateField.Group>

        <DateRangePicker.Popover className="border border-white/10 bg-[#141414]/95 backdrop-blur-2xl rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.8)] p-3 z-[9999]">
          <RangeCalendar
            aria-label={label || `${startName} to ${endName}`}
            className="text-white select-none"
            minValue={parsedMin}
            maxValue={parsedMax}
          >
            <RangeCalendar.Header className="flex items-center justify-between pb-3 mb-2 border-b border-white/10">
              <RangeCalendar.Heading className="text-xs font-black uppercase tracking-wider text-white" />
              <div className="flex items-center gap-1">
                <RangeCalendar.NavButton
                  slot="previous"
                  className="text-white/60 hover:text-white p-1.5 rounded-lg hover:bg-white/10 cursor-pointer transition-colors"
                />
                <RangeCalendar.NavButton
                  slot="next"
                  className="text-white/60 hover:text-white p-1.5 rounded-lg hover:bg-white/10 cursor-pointer transition-colors"
                />
              </div>
            </RangeCalendar.Header>
            <RangeCalendar.Grid className="w-full border-separate border-spacing-1">
              <RangeCalendar.GridHeader>
                {(day) => (
                  <RangeCalendar.HeaderCell className="text-[10px] font-bold text-white/40 uppercase text-center p-1 font-mono">
                    {day}
                  </RangeCalendar.HeaderCell>
                )}
              </RangeCalendar.GridHeader>
              <RangeCalendar.GridBody>
                {(date) => (
                  <RangeCalendar.Cell
                    date={date}
                    className="text-xs font-mono p-2 rounded-lg text-center cursor-pointer hover:bg-white/10 data-[selected=true]:bg-red-600/30 data-[selected=true]:text-white data-[selection-start=true]:bg-red-600 data-[selection-start=true]:text-white data-[selection-end=true]:bg-red-600 data-[selection-end=true]:text-white data-[today=true]:border data-[today=true]:border-red-500/50 data-[disabled=true]:opacity-30 data-[disabled=true]:pointer-events-none transition-colors"
                  />
                )}
              </RangeCalendar.GridBody>
            </RangeCalendar.Grid>
          </RangeCalendar>
        </DateRangePicker.Popover>
      </DateRangePicker>

      {(helperText || minValue || maxValue) && (
        <p className="text-[9px] text-red-500/80 font-bold uppercase tracking-widest mt-2 text-center drop-shadow-[0_0_10px_rgba(239,68,68,0.2)]">
          {helperText || `Valid Window: ${minValue ? new Date(minValue).toLocaleDateString("en-GB") : "Any"} TO ${maxValue ? new Date(maxValue).toLocaleDateString("en-GB") : "Any"}`}
        </p>
      )}
    </div>
  );
}
