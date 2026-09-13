"use client";

import React from "react";
import { Tooltip } from "@heroui/react";

export interface HeroTooltipProps {
  content: React.ReactNode;
  children: React.ReactElement;
  delay?: number;
  placement?: "top" | "bottom" | "left" | "right";
  className?: string;
}

export default function HeroTooltip({
  content,
  children,
  delay = 150,
  placement = "top",
  className = "",
}: HeroTooltipProps) {
  if (!content) return children;

  return (
    <Tooltip delay={delay}>
      <Tooltip.Trigger>{children}</Tooltip.Trigger>
      <Tooltip.Content
        placement={placement}
        showArrow
        className={`bg-[#141414]/95 border border-white/10 text-white text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-lg backdrop-blur-xl shadow-2xl z-[99999] pointer-events-none select-none ${className}`}
      >
        <Tooltip.Arrow className="fill-[#141414] stroke-white/10" />
        {content}
      </Tooltip.Content>
    </Tooltip>
  );
}
