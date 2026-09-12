"use client";

import React, { useState } from "react";
import { Calendar, DateField, DatePicker } from "@heroui/react";
import { parseDate, CalendarDate } from "@internationalized/date";

export interface HeroDatePickerProps {
  name?: string;
  id?: string;
  label?: string;
  defaultValue?: string | null;
  value?: string | null;
  onChange?: (value: string) => void;
  minValue?: string | null;
  maxValue?: string | null;
  isRequired?: boolean;
  isDisabled?: boolean;
  className?: string;
  inputClassName?: string;
  error?: string;
}

export default function HeroDatePicker({
  name,
  id,
  label,
  defaultValue,
  value,
  onChange,
  minValue,
  maxValue,
  isRequired = false,
  isDisabled = false,
  className = "",
  inputClassName = "",
  error,
}: HeroDatePickerProps) {
  const parseSafe = (val: string | null | undefined): CalendarDate | undefined => {
    if (!val) return undefined;
    try {
      const s = String(val).slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return parseDate(s);
    } catch {}
    return undefined;
  };

  const isControlled = value !== undefined;
  const [uncontrolledDate, setUncontrolledDate] = useState<CalendarDate | undefined>(parseSafe(defaultValue));
  const activeDate = isControlled ? parseSafe(value) : uncontrolledDate;

  const parsedMin = parseSafe(minValue);
  const parsedMax = parseSafe(maxValue);

  const handleChange = (date: any) => {
    const strVal = date ? date.toString() : "";
    if (!isControlled) {
      setUncontrolledDate(date ? parseSafe(date.toString()) : undefined);
    }
    if (onChange) {
      onChange(strVal);
    }
  };

  const dateString = activeDate ? activeDate.toString() : "";

  return (
    <div className={`relative group w-full ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className="block text-[10px] font-black uppercase text-white/40 tracking-widest mb-2 group-focus-within:text-red-500 transition-colors"
        >
          {label} {isRequired && <span className="text-red-500">*</span>}
        </label>
      )}

      {/* Hidden input for 100% reliable Server Action FormData serialization */}
      {name && (
        <input
          type="hidden"
          name={name}
          id={id}
          value={dateString}
          required={isRequired}
        />
      )}

      <DatePicker
        value={activeDate || null}
        onChange={handleChange}
        minValue={parsedMin}
        maxValue={parsedMax}
        isRequired={isRequired}
        isDisabled={isDisabled}
        className="w-full"
      >
        <DateField.Group
          className={`w-full bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl py-3.5 px-5 text-sm text-white font-bold hover:border-white/20 focus-within:border-red-500 focus-within:bg-white/5 focus-within:shadow-[0_0_15px_rgba(239,68,68,0.2)] transition-all flex items-center justify-between ${
            isDisabled ? "opacity-50 cursor-not-allowed" : ""
          } ${inputClassName}`}
        >
          <DateField.Input className="flex items-center gap-0.5">
            {(segment) => (
              <DateField.Segment
                segment={segment}
                className="text-white focus:bg-red-600/40 focus:text-white rounded px-0.5 outline-none font-mono"
              />
            )}
          </DateField.Input>
          <DateField.Suffix>
            <DatePicker.Trigger className="text-white/40 hover:text-red-400 focus:text-red-400 transition-colors p-1 cursor-pointer flex items-center justify-center">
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
            </DatePicker.Trigger>
          </DateField.Suffix>
        </DateField.Group>

        <DatePicker.Popover className="border border-white/10 bg-[#141414]/95 backdrop-blur-2xl rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.8)] p-3 z-[9999]">
          <Calendar
            aria-label={label || "Select date"}
            className="text-white select-none"
            minValue={parsedMin}
            maxValue={parsedMax}
          >
            <Calendar.Header className="flex items-center justify-between pb-3 mb-2 border-b border-white/10">
              <Calendar.Heading className="text-xs font-black uppercase tracking-wider text-white" />
              <div className="flex items-center gap-1">
                <Calendar.NavButton
                  slot="previous"
                  className="text-white/60 hover:text-white p-1.5 rounded-lg hover:bg-white/10 cursor-pointer transition-colors"
                />
                <Calendar.NavButton
                  slot="next"
                  className="text-white/60 hover:text-white p-1.5 rounded-lg hover:bg-white/10 cursor-pointer transition-colors"
                />
              </div>
            </Calendar.Header>
            <Calendar.Grid className="w-full border-separate border-spacing-1">
              <Calendar.GridHeader>
                {(day) => (
                  <Calendar.HeaderCell className="text-[10px] font-bold text-white/40 uppercase text-center p-1 font-mono">
                    {day}
                  </Calendar.HeaderCell>
                )}
              </Calendar.GridHeader>
              <Calendar.GridBody>
                {(date) => (
                  <Calendar.Cell
                    date={date}
                    className="text-xs font-mono p-2 rounded-lg text-center cursor-pointer hover:bg-white/10 data-[selected=true]:bg-red-600 data-[selected=true]:text-white data-[today=true]:border data-[today=true]:border-red-500/50 data-[disabled=true]:opacity-30 data-[disabled=true]:pointer-events-none transition-colors"
                  />
                )}
              </Calendar.GridBody>
            </Calendar.Grid>
          </Calendar>
        </DatePicker.Popover>
      </DatePicker>

      {error && (
        <p className="text-[10px] text-red-500 font-bold uppercase tracking-widest mt-1">
          {error}
        </p>
      )}
    </div>
  );
}
