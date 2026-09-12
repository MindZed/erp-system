"use client";

import React, { useState, useEffect } from "react";
import { Select, ListBox } from "@heroui/react";

export interface HeroSelectOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface HeroSelectProps {
  name?: string;
  id?: string;
  label?: string;
  placeholder?: string;
  defaultValue?: string | null;
  value?: string;
  onChange?: ((value: string) => void) | ((e: { target: { name: string; value: string }; currentTarget: { name: string; value: string } }) => void);
  options: HeroSelectOption[];
  isRequired?: boolean;
  isDisabled?: boolean;
  className?: string;
  triggerClassName?: string;
  error?: string;
}

export default function HeroSelect({
  name,
  id,
  label,
  placeholder = "SELECT OPTION",
  defaultValue,
  value,
  onChange,
  options = [],
  isRequired = false,
  isDisabled = false,
  className = "",
  triggerClassName = "",
  error,
}: HeroSelectProps) {
  const toInternalKey = (val: string | null | undefined): string | undefined => {
    if (val === null || val === undefined || val === "") return undefined;
    return String(val);
  };

  const toExternalValue = (key: any): string => {
    if (!key || key === "__EMPTY__") return "";
    return String(key);
  };

  const isControlled = value !== undefined;
  const [uncontrolledKey, setUncontrolledKey] = useState<string | undefined>(toInternalKey(defaultValue));
  const activeKey = isControlled ? toInternalKey(value) : uncontrolledKey;

  const handleSelectionChange = (key: any) => {
    const extVal = toExternalValue(key);
    if (!isControlled) {
      setUncontrolledKey(toInternalKey(extVal));
    }
    if (onChange) {
      // Support both (val: string) and (e: { target: { value } })
      try {
        (onChange as any)({
          target: { name: name || "", value: extVal },
          currentTarget: { name: name || "", value: extVal },
        });
      } catch {
        (onChange as any)(extVal);
      }
    }
  };

  const currentExternalValue = toExternalValue(activeKey);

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
          value={currentExternalValue}
          required={isRequired}
        />
      )}

      <Select
        selectedKey={activeKey}
        onSelectionChange={handleSelectionChange}
        isDisabled={isDisabled}
        placeholder={placeholder}
        className="w-full"
      >
        <Select.Trigger
          className={`w-full bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl py-3.5 px-5 text-sm text-white font-bold hover:border-white/20 focus:border-red-500 focus:bg-white/5 focus:shadow-[0_0_15px_rgba(239,68,68,0.2)] transition-all flex items-center justify-between cursor-pointer outline-none relative ${
            isDisabled ? "opacity-50 cursor-not-allowed" : ""
          } ${triggerClassName}`}
        >
          <Select.Value className="text-white font-bold text-sm truncate text-left flex-1 pr-3">
            {({ isPlaceholder, selectedItem }) => {
              if (isPlaceholder && !activeKey) {
                return <span className="text-white/40 font-medium">{placeholder}</span>;
              }
              const selectedOpt = options.find((o) => {
                const k = !o.value ? "__EMPTY__" : String(o.value);
                return k === String(activeKey);
              });
              const displayLabel = selectedOpt?.label || (selectedItem as any)?.textValue || placeholder;
              return <span className="truncate">{displayLabel}</span>;
            }}
          </Select.Value>
          <Select.Indicator className="!relative !inset-auto !w-3.5 !h-3.5 !size-3.5 text-white/40 group-hover:text-red-400 group-focus-within:text-red-500 transition-transform shrink-0" />
        </Select.Trigger>

        <Select.Popover className="border border-white/10 bg-[#141414]/95 backdrop-blur-2xl rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.8)] p-2 z-[9999] min-w-[var(--trigger-width)] max-h-[300px] overflow-y-auto">
          <ListBox className="outline-none space-y-1">
            {options.map((opt) => {
              const itemKey = opt.value === "" ? "__EMPTY__" : opt.value;
              const isSelected = activeKey !== undefined && String(activeKey) === String(itemKey);
              return (
                <ListBox.Item
                  key={itemKey}
                  id={itemKey}
                  textValue={opt.label}
                  isDisabled={opt.disabled}
                  className="px-4 py-2.5 rounded-xl text-xs font-mono font-bold uppercase tracking-wider text-white/80 hover:text-white hover:bg-white/10 data-[selected=true]:bg-red-600/20 data-[selected=true]:text-red-400 data-[focused=true]:bg-white/10 cursor-pointer flex items-center justify-between transition-colors select-none outline-none"
                >
                  {({ isSelected: isAriaSelected }) => {
                    const isItemActive = isAriaSelected || isSelected;
                    return (
                      <>
                        <div className="flex flex-col text-left">
                          <span>{opt.label}</span>
                          {opt.description && (
                            <span className="text-[10px] text-white/40 font-normal lowercase tracking-normal">
                              {opt.description}
                            </span>
                          )}
                        </div>
                        {isItemActive && (
                          <span
                            data-slot="list-box-item-indicator"
                            className="text-red-500 font-bold ml-2 text-xs flex items-center shrink-0"
                          >
                            <svg
                              className="w-3.5 h-3.5"
                              viewBox="0 0 20 20"
                              fill="currentColor"
                            >
                              <path
                                fillRule="evenodd"
                                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                clipRule="evenodd"
                              />
                            </svg>
                          </span>
                        )}
                      </>
                    );
                  }}
                </ListBox.Item>
              );
            })}
          </ListBox>
        </Select.Popover>
      </Select>

      {error && (
        <p className="text-[10px] text-red-500 font-bold uppercase tracking-widest mt-1">
          {error}
        </p>
      )}
    </div>
  );
}
