import React from "react";

interface CurrencyValueProps {
  value: string | number;
  currency?: string;
  className?: string;
}

export default function CurrencyValue({ value, currency = "INR", className = "" }: CurrencyValueProps) {
  const str = typeof value === "number" ? value.toLocaleString("en-IN") : String(value);

  // If the string already starts with a currency symbol
  if (str.startsWith("₹")) {
    return (
      <span className={`inline-flex items-baseline ${className}`}>
        <span className="text-[0.72em] font-normal mr-0.5 opacity-90 select-none">₹</span>
        <span>{str.slice(1)}</span>
      </span>
    );
  }

  if (str.startsWith("$")) {
    return (
      <span className={`inline-flex items-baseline ${className}`}>
        <span className="text-[0.78em] font-normal mr-0.5 opacity-90 select-none">$</span>
        <span>{str.slice(1)}</span>
      </span>
    );
  }

  if (str.startsWith("€")) {
    return (
      <span className={`inline-flex items-baseline ${className}`}>
        <span className="text-[0.78em] font-normal mr-0.5 opacity-90 select-none">€</span>
        <span>{str.slice(1)}</span>
      </span>
    );
  }

  // Prepend based on currency code
  const symbol = currency === "INR" ? "₹" : currency === "USD" ? "$" : currency === "EUR" ? "€" : currency;
  const symbolScale = currency === "INR" ? "text-[0.72em]" : "text-[0.78em]";

  return (
    <span className={`inline-flex items-baseline ${className}`}>
      <span className={`${symbolScale} font-normal mr-0.5 opacity-90 select-none`}>{symbol}</span>
      <span>{str}</span>
    </span>
  );
}
