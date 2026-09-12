"use client";

import { Chip } from "@heroui/react";
import React from "react";

export type HeroChipColor = "default" | "accent" | "success" | "warning" | "danger";
export type HeroChipVariant = "primary" | "secondary" | "tertiary" | "soft";

interface HeroChipProps {
  children: React.ReactNode;
  color?: HeroChipColor;
  variant?: HeroChipVariant;
  size?: "sm" | "md" | "lg";
  className?: string;
  icon?: React.ReactNode;
}

export default function HeroChip({
  children,
  color = "default",
  variant = "soft",
  size = "sm",
  className = "",
  icon,
}: HeroChipProps) {
  return (
    <Chip
      color={color}
      variant={variant}
      size={size}
      className={`font-black uppercase tracking-widest text-[10px] inline-flex items-center gap-1.5 transition-all ${className}`}
    >
      {icon}
      <Chip.Label>{children}</Chip.Label>
    </Chip>
  );
}
