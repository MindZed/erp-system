// src/app/components/dropdown.tsx

"use client";

import React, { useEffect, useRef, useState } from "react";
import { Down, Up } from "./Svgs/svgs";

type Props = {
  label: string | React.ReactNode;
  labelSvg?: React.ReactNode;
  reactCompo: React.ReactNode;
  align?: "left" | "right";
  alignContent?: "left" | "right";
  buttonClassName?: string;
  panelClassName?: string;
};

export default function DropdownButton({
  label,
  labelSvg,
  reactCompo,
  align = "right",
  alignContent = "right",
  buttonClassName = "",
  panelClassName = "",
}: Props) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    function handleDocumentClick(e: MouseEvent) {
      if (!wrapperRef.current) return;
      if (wrapperRef.current.contains(e.target as Node)) return;
      if (document.querySelector(".modal-open")) return;
      setOpen(false);
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("click", handleDocumentClick);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("click", handleDocumentClick);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  return (
    <div className="relative inline-block text-left" ref={wrapperRef}>
      <button
        ref={buttonRef}
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          setOpen((s) => !s);
        }}
        // Removed fixed rounded-3xl and px-3 to let the Header pass styles through
        className={`flex items-center transition outline-0 ${buttonClassName || "bg-zGrey-1 rounded-full px-4"}`}
      >
        {labelSvg}
        {label}
        {open ? <Up className="h-4 ml-2 opacity-50" /> : <Down className="h-4 ml-2 opacity-50" />}
      </button>

      {open && (
        <div
          role="menu"
          tabIndex={-1}
          // UPDATED: Changed w-42 to min-w-[280px] and removed internal px-3
          className={`absolute z-[100] mt-3 min-w-[280px] overflow-hidden rounded-[1.5rem] bg-zGrey-1 border border-zGrey-2 shadow-2xl outline-0 animate-in fade-in zoom-in-95 duration-200 ${
            align === "right" ? "right-0" : "left-0"
          } ${panelClassName}`}
        >
          <div
            className={`flex flex-col ${alignContent === "right" ? "items-end text-right" : "items-start text-left"}`}
            onClick={() => {
              // Close faster for better UX
              setTimeout(() => setOpen(false), 300);
            }}
          >
            {reactCompo}
          </div>
        </div>
      )}
    </div>
  );
}