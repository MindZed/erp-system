"use client";

import React, { useEffect, useRef } from "react";
import * as echarts from "echarts";

// ─── WEEKLY HOURS BAR CHART ─────────────────────────────
interface WeeklyHoursChartProps {
  data: { day: string; hours: number }[];
}

export function WeeklyHoursChart({ data }: WeeklyHoursChartProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    if (!chartRef.current) return;

    chartInstance.current = echarts.init(chartRef.current, undefined, {
      renderer: "canvas",
    });

    const maxHours = Math.max(...data.map((d) => d.hours), 12);

    const option: echarts.EChartsOption = {
      tooltip: {
        trigger: "axis",
        backgroundColor: "#1F2022",
        borderColor: "#28292B",
        textStyle: { color: "#fff", fontSize: 11, fontWeight: "bold" },
        formatter: (params: any) => {
          const p = params[0];
          return `<strong>${p.name}</strong><br/>${p.value}h`;
        },
      },
      grid: {
        left: 40,
        right: 16,
        top: 20,
        bottom: 32,
      },
      xAxis: {
        type: "category",
        data: data.map((d) => d.day),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: "#B9B9B9",
          fontSize: 10,
          fontWeight: 800,
        },
      },
      yAxis: {
        type: "value",
        max: Math.ceil(maxHours / 2) * 2,
        splitNumber: 4,
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: {
          lineStyle: { color: "#28292B", type: "dashed" },
        },
        axisLabel: {
          color: "#666",
          fontSize: 10,
          formatter: (val: number) => `${val}h`,
        },
      },
      series: [
        {
          type: "bar",
          data: data.map((d) => d.hours),
          barWidth: "40%",
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: "#b33030" },
              { offset: 1, color: "#7a1f1f" },
            ]),
            borderRadius: [4, 4, 0, 0],
          },
          emphasis: {
            itemStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: "#e04040" },
                { offset: 1, color: "#b33030" },
              ]),
            },
          },
          label: {
            show: true,
            position: "top",
            color: "#B9B9B9",
            fontSize: 10,
            fontWeight: "bold",
            formatter: (params: any) =>
              params.value > 0 ? `${params.value}h` : "",
          },
        },
      ],
      animation: true,
      animationDuration: 1000,
      animationEasing: "cubicOut",
    };

    chartInstance.current.setOption(option);

    const handleResize = () => chartInstance.current?.resize();
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      chartInstance.current?.dispose();
    };
  }, [data]);

  return <div ref={chartRef} className="w-full h-full" />;
}

// ─── GAUGE CHART (Contribution / Sales) ─────────────────
interface GaugeChartProps {
  percent: number;
  title: string;
}

export function GaugeChart({ percent, title }: GaugeChartProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    if (!chartRef.current) return;

    chartInstance.current = echarts.init(chartRef.current, undefined, {
      renderer: "canvas",
    });

    const option: echarts.EChartsOption = {
      series: [
        {
          type: "gauge",
          startAngle: 220,
          endAngle: -40,
          min: 0,
          max: 100,
          splitNumber: 10,
          radius: "90%",
          center: ["50%", "55%"],
          axisLine: {
            lineStyle: {
              width: 12,
              color: [
                [percent / 100, "#b33030"],
                [1, "#28292B"],
              ],
            },
          },
          pointer: { show: false },
          axisTick: { show: false },
          splitLine: { show: false },
          axisLabel: { show: false },
          detail: {
            valueAnimation: true,
            formatter: `{value}%`,
            color: "#fff",
            fontSize: 22,
            fontWeight: 800,
            offsetCenter: [0, "10%"],
          },
          data: [{ value: percent }],
        },
      ],
      animation: true,
      animationDuration: 1500,
      animationEasing: "cubicOut",
    };

    chartInstance.current.setOption(option);

    const handleResize = () => chartInstance.current?.resize();
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      chartInstance.current?.dispose();
    };
  }, [percent, title]);

  return (
    <div className="flex flex-col items-center">
      <div ref={chartRef} className="w-[140px] h-[120px]" />
      <p className="text-[10px] uppercase font-black text-zGrey-3 tracking-[0.2em] -mt-2">
        {title}
      </p>
    </div>
  );
}

// ─── PROJECT TIMELINE (Gantt-like horizontal bars) ──────
interface TimelinePhase {
  name: string;
  color: string;
  tasks: { name: string; startDate: Date | null; endDate: Date | null; status: string }[];
}

interface ProjectTimelineChartProps {
  phases: TimelinePhase[];
  projectStartDate?: string | null;
  projectEndDate?: string | null;
}

export function ProjectTimelineChart({
  phases,
  projectStartDate,
  projectEndDate,
}: ProjectTimelineChartProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    if (!chartRef.current) return;

    chartInstance.current = echarts.init(chartRef.current, undefined, {
      renderer: "canvas",
    });

    // Filter phases that have tasks
    const activePhases = phases.filter((p) => p.tasks.length > 0);
    // Also include empty phases for the visual (showing the full list)
    const allPhaseNames = phases.map((p) => p.name).reverse();

    // Calculate project date range
    let minDate = new Date();
    let maxDate = new Date();

    if (projectStartDate) minDate = new Date(projectStartDate);
    if (projectEndDate) maxDate = new Date(projectEndDate);

    // If no project dates, derive from tasks
    if (!projectStartDate || !projectEndDate) {
      const allDates: Date[] = [];
      for (const phase of activePhases) {
        for (const task of phase.tasks) {
          if (task.startDate) allDates.push(new Date(task.startDate));
          if (task.endDate) allDates.push(new Date(task.endDate));
        }
      }
      if (allDates.length > 0) {
        minDate = new Date(Math.min(...allDates.map((d) => d.getTime())));
        maxDate = new Date(Math.max(...allDates.map((d) => d.getTime())));
      }
    }

    // Pad the range
    minDate.setDate(minDate.getDate() - 7);
    maxDate.setDate(maxDate.getDate() + 7);

    // Build series data
    const seriesData: any[] = [];

    for (const phase of phases) {
      const phaseIndex = allPhaseNames.indexOf(phase.name);
      if (phase.tasks.length === 0) continue;

      for (const task of phase.tasks) {
        const start = task.startDate
          ? new Date(task.startDate).getTime()
          : minDate.getTime();
        const end = task.endDate
          ? new Date(task.endDate).getTime()
          : maxDate.getTime();

        seriesData.push({
          name: task.name,
          value: [phaseIndex, start, end, task.status],
          itemStyle: {
            color: phase.color,
            opacity: task.status === "COMPLETED" ? 1 : 0.7,
            borderRadius: 3,
          },
        });
      }
    }

    const option: echarts.EChartsOption = {
      tooltip: {
        trigger: "item",
        backgroundColor: "#1F2022",
        borderColor: "#28292B",
        textStyle: { color: "#fff", fontSize: 10 },
        formatter: (params: any) => {
          const val = params.value;
          const start = new Date(val[1]).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          });
          const end = new Date(val[2]).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          });
          return `<strong>${params.name}</strong><br/>${start} — ${end}<br/>Status: ${val[3]}`;
        },
      },
      grid: {
        left: 80,
        right: 16,
        top: 8,
        bottom: 32,
      },
      xAxis: {
        type: "time",
        min: minDate.getTime(),
        max: maxDate.getTime(),
        axisLine: { lineStyle: { color: "#28292B" } },
        axisTick: { show: false },
        axisLabel: {
          color: "#666",
          fontSize: 8,
          formatter: (val: number) => {
            const d = new Date(val);
            return `${d.getDate()} ${d.toLocaleDateString("en-US", { month: "short" })}`;
          },
        },
        splitLine: {
          show: true,
          lineStyle: { color: "#1a1a1a", type: "dashed" },
        },
      },
      yAxis: {
        type: "category",
        data: allPhaseNames,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: "#B9B9B9",
          fontSize: 9,
          fontWeight: 800,
        },
      },
      series: [
        {
          type: "custom",
          renderItem: (
            params: echarts.CustomSeriesRenderItemParams,
            api: echarts.CustomSeriesRenderItemAPI
          ) => {
            const categoryIndex = api.value(0) as number;
            const start = api.coord([api.value(1), categoryIndex]);
            const end = api.coord([api.value(2), categoryIndex]);
            const height = (api.size?.([0, 1]) as number[])?.[1] * 0.5 || 16;

            const rectShape = echarts.graphic.clipRectByRect(
              {
                x: start[0],
                y: start[1] - height / 2,
                width: Math.max(end[0] - start[0], 6),
                height: height,
              },
              {
                x: (params.coordSys as any).x,
                y: (params.coordSys as any).y,
                width: (params.coordSys as any).width,
                height: (params.coordSys as any).height,
              }
            );

            if (rectShape) {
              return {
                type: "rect",
                transition: ["shape"],
                shape: rectShape,
                style: api.style(),
              };
            }
            return undefined as any;
          },
          encode: {
            x: [1, 2],
            y: 0,
          },
          data: seriesData,
        },
      ],
      animation: true,
      animationDuration: 800,
    };

    chartInstance.current.setOption(option);

    const handleResize = () => chartInstance.current?.resize();
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      chartInstance.current?.dispose();
    };
  }, [phases, projectStartDate, projectEndDate]);

  return <div ref={chartRef} className="w-full h-full" />;
}
