"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as echarts from "echarts";
import type { TaskStatus } from "@prisma/client";

type GanttTask = {
  id: string;
  name: string;
  startDate: Date | string | null;
  endDate: Date | string | null;
  status: TaskStatus;
};

interface ProjectGanttChartProps {
  tasks: GanttTask[];
  projectStartDate?: Date | string | null;
  projectEndDate?: Date | string | null;
}

function toTime(value: Date | string | null | undefined): number | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  const t = d.getTime();
  return Number.isNaN(t) ? null : t;
}

function formatDate(value: number): string {
  try {
    return new Date(value).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "--";
  }
}

export default function ProjectGanttChart({ tasks, projectStartDate, projectEndDate }: ProjectGanttChartProps) {
  const elRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const [todayTimestamp, setTodayTimestamp] = useState<number | null>(null);

  const theme = useMemo(() => {
    if (typeof window === "undefined") {
      return {
        primaryRed: "#b33030",
        zGrey1: "#1F2022",
        zGrey2: "#28292B",
        zGrey3: "#B9B9B9",
        zBlack: "#151515",
        active: "#0ACF83", // Green for completed
        inProgress: "#3B82F6", // Blue for in progress
        pending: "#F59E0B", // Amber for pending
      };
    }

    const css = getComputedStyle(document.documentElement);
    const pick = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;

    return {
      primaryRed: pick("--color-primaryRed", "#b33030"),
      zGrey1: pick("--color-zGrey-1", "#1F2022"),
      zGrey2: pick("--color-zGrey-2", "#28292B"),
      zGrey3: pick("--color-zGrey-3", "#B9B9B9"),
      zBlack: pick("--color-zBlack", "#151515"),
      active: pick("--color-active", "#0ACF83"),
      inProgress: pick("--color-inProgress", "#3B82F6"),
      pending: pick("--color-pending", "#F59E0B"),
    };
  }, []);

  const datedTasks = useMemo(() => {
    const rows = tasks
      .map((t) => {
        const rawStart = toTime(t.startDate);
        const rawEnd = toTime(t.endDate);
        const start = rawStart ?? rawEnd;
        const end = rawEnd ?? rawStart;
        if (!start || !end) return null;
        return {
          id: t.id,
          name: t.name,
          start,
          end,
          status: t.status,
        };
      })
      .filter(Boolean) as Array<{ id: string; name: string; start: number; end: number; status: TaskStatus }>;

    rows.sort((a, b) => a.start - b.start || a.end - b.end || a.name.localeCompare(b.name));
    return rows;
  }, [tasks]);

  useEffect(() => {
    setTodayTimestamp(Date.now());
  }, []);

  const option = useMemo((): echarts.EChartsOption | null => {
    if (datedTasks.length === 0) return null;

    const categories = datedTasks.map((t) => t.name);
    const data = datedTasks.map((t, idx) => [t.start, t.end, idx, t.status, t.name]);

    const statusColor = (status: TaskStatus): string => {
      switch (status) {
        case "COMPLETED":
          return theme.active; // Green
        case "IN_PROGRESS":
          return theme.inProgress; // Blue 
        case "PENDING":
          return theme.pending; // Amber
        case "ON_HOLD":
          return theme.zGrey3; // Grey
        default:
          return theme.primaryRed;
      }
    };

    // Array of soft, visually pleasing distinct colors for tasks
    const softPalette = [
      "#818CF8", // Soft Indigo
      "#34D399", // Soft Emerald
      "#FBBF24", // Soft Amber
      "#F87171", // Soft Red
      "#A78BFA", // Soft Violet
      "#60A5FA", // Soft Blue
      "#F472B6", // Soft Pink
      "#2DD4BF", // Soft Teal
    ];

    const pStart = toTime(projectStartDate);
    const pEnd = toTime(projectEndDate);

    const minFromData = Math.min(...datedTasks.map((t) => t.start));
    const maxFromData = Math.max(...datedTasks.map((t) => t.end));

    const axisMin = pStart ?? minFromData;
    const axisMax = pEnd ?? maxFromData;

    const renderItem: echarts.CustomSeriesRenderItem = (params, api) => {
      const categoryIndex = api.value(2) as number;
      const start = api.coord([api.value(0) as number, categoryIndex]);
      const end = api.coord([api.value(1) as number, categoryIndex]);
      
      const apiSize = api.size?.([0, 1]) as number[] | undefined;
      const height = (apiSize ? apiSize[1] : 20) * 0.6; 
      
      const width = end[0] - start[0];
      const status = api.value(3) as TaskStatus;
      const coordSys = params.coordSys as any;

      const rectShape = echarts.graphic.clipRectByRect(
        {
          x: start[0],
          y: start[1] - height / 2,
          width: Math.max(4, width),
          height,
        },
        {
          x: coordSys.x,
          y: coordSys.y,
          width: coordSys.width,
          height: coordSys.height,
        }
      );

      if (!rectShape) return null;
      
      // Determine Colors
      const hoverStatusColor = statusColor(status);
      const baseTaskColor = softPalette[categoryIndex % softPalette.length];

      return {
        type: "rect",
        // Smooth transition on shape and style (color)
        transition: ["shape", "style"], 
        shape: {
          ...rectShape,
          r: 6, // Rounded Corners
        },
        style: {
          fill: baseTaskColor, // Soft color by default
          stroke: theme.zBlack, 
          lineWidth: 2,
          shadowBlur: 2,
          shadowColor: "rgba(0,0,0,0.3)",
          shadowOffsetY: 2,
        },
        emphasis: {
          style: {
            fill: hoverStatusColor, // Status color reveals on hover!
            stroke: hoverStatusColor,
            shadowBlur: 12,
            shadowColor: hoverStatusColor,
          }
        }
      };
    };

    return {
      backgroundColor: "transparent",
      animation: true, 
      grid: {
        left: 240, 
        right: 32,
        top: 32,
        bottom: 40,
        containLabel: false,
      },
      tooltip: {
        trigger: "item",
        backgroundColor: theme.zGrey1,
        borderColor: theme.zGrey2,
        padding: 12,
        textStyle: { color: "#fff", fontWeight: 500, fontSize: 12 },
        formatter: (p: any) => {
          const v = p?.value as any[] | undefined;
          if (!v) return "";
          const start = Number(v[0]);
          const end = Number(v[1]);
          const categoryIndex = Number(v[2]);
          const status = v[3] as TaskStatus;
          const name = String(v[4] ?? "Task");
          
          const sColor = statusColor(status);
          const tColor = softPalette[categoryIndex % softPalette.length];
          const statusText = status.replace(/_/g, " ");

          // Rich HTML Tooltip showing both colors
          return `
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
              <span style="width: 12px; height: 12px; border-radius: 3px; background-color: ${tColor};"></span>
              <strong style="font-size: 14px; font-weight: 800; color: #fff;">${name}</strong>
            </div>
            <div style="color: ${theme.zGrey3}; font-size: 12px; padding-left: 20px; margin-bottom: 4px; display: flex; align-items: center; gap: 6px;">
              <span>Status:</span>
              <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background-color: ${sColor}; box-shadow: 0 0 4px ${sColor};"></span>
              <span style="color: ${sColor}; font-weight: 700;">${statusText}</span>
            </div>
            <div style="color: #fff; font-size: 11px; padding-left: 20px;">
              ${formatDate(start)} → ${formatDate(end)}
            </div>
          `;
        },
      },
      xAxis: {
        type: "time",
        min: axisMin,
        max: axisMax,
        axisLine: { lineStyle: { color: theme.zGrey2 } },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: theme.zGrey2, type: "dashed", opacity: 0.4 } },
        axisLabel: { color: theme.zGrey3, fontWeight: 700, fontSize: 11, padding: [6, 0, 0, 0] },
      },
      yAxis: {
        type: "category",
        data: categories,
        axisLine: { lineStyle: { color: theme.zGrey2 } },
        axisTick: { show: false },
        axisLabel: {
          color: theme.zGrey3,
          fontWeight: 700,
          fontSize: 12,
          width: 220,
          overflow: "truncate",
          padding: [0, 16, 0, 0]
        },
        splitLine: { show: true, lineStyle: { color: theme.zGrey2, opacity: 0.2 } },
      },
      series: [
        {
          type: "custom",
          renderItem,
          data,
          encode: {
            x: [0, 1],
            y: 2,
          },
          markLine: {
            symbol: ["none", "none"],
            data: todayTimestamp ? [{ xAxis: todayTimestamp }] : [],
            label: {
              show: true,
              formatter: "Today",
              position: "start",
              color: "#fff",
              backgroundColor: theme.primaryRed,
              padding: [4, 8],
              borderRadius: 4,
              fontSize: 10,
              fontWeight: "bold",
            },
            lineStyle: {
              color: theme.primaryRed,
              type: "solid",
              width: 1.5,
              opacity: 0.8,
            },
          },
        } as any,
      ],
    };
  }, [datedTasks, projectStartDate, projectEndDate, theme, todayTimestamp]);

  useEffect(() => {
    if (!elRef.current) return;

    const chart = echarts.init(elRef.current, undefined, { renderer: "canvas" });
    chartRef.current = chart;

    const ro = new ResizeObserver(() => {
      chart.resize();
    });
    ro.observe(elRef.current);

    return () => {
      ro.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    if (!option) {
      chart.clear();
      return;
    }

    chart.setOption(option, { notMerge: true });
  }, [option]);

  if (tasks.length === 0) {
    return (
      <div className="bg-zGrey-1 border border-zGrey-2 rounded-2xl shadow-2xl p-6 flex flex-col items-center justify-center min-h-80">
        <h3 className="text-sm font-black uppercase tracking-widest text-white mb-2">Timeline (Gantt)</h3>
        <p className="text-xs text-zGrey-3 font-semibold uppercase tracking-wider">No tasks initialized.</p>
      </div>
    );
  }

  if (datedTasks.length === 0) {
    return (
      <div className="bg-zGrey-1 border border-zGrey-2 rounded-2xl shadow-2xl p-6 flex flex-col items-center justify-center min-h-80">
        <h3 className="text-sm font-black uppercase tracking-widest text-white mb-2">Timeline (Gantt)</h3>
        <p className="text-xs text-zGrey-3 font-semibold uppercase tracking-wider">Add task start/end dates to render the timeline.</p>
      </div>
    );
  }

  const height = Math.min(680, Math.max(320, datedTasks.length * 48));

  return (
    <div className="bg-zGrey-1 border border-zGrey-2 rounded-2xl shadow-2xl overflow-hidden transition-all">
      <div className="px-6 py-5 border-b border-zGrey-2 bg-linear-to-r from-zBlack/40 to-transparent flex items-center justify-between">
        <div>
          <h3 className="text-sm font-black uppercase tracking-widest text-white">Timeline (Gantt)</h3>
          <p className="text-xs text-zGrey-3 font-bold uppercase tracking-widest mt-1">
            {datedTasks.length} Active {datedTasks.length === 1 ? 'Task' : 'Tasks'}
          </p>
        </div>
        <div className="hidden sm:flex items-center gap-4 text-[10px] uppercase font-bold text-zGrey-3 tracking-widest">
           <span><span className="inline-block w-2 h-2 rounded-full bg-active mr-1"></span>Completed</span>
           <span><span className="inline-block w-2 h-2 rounded-full bg-blue-400 mr-1"></span>In Progress</span>
           <span><span className="inline-block w-2 h-2 rounded-full bg-yellow-500 mr-1"></span>Pending</span>
        </div>
      </div>

      <div className="p-2 sm:p-4">
        <div ref={elRef} style={{ width: "100%", height }} />
      </div>
    </div>
  );
}
