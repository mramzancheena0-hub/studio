"use client"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend } from "recharts"
import { ChartTooltipContent, ChartContainer, type ChartConfig } from "@/components/ui/chart"

const chartConfig = {
  "Alice Johnson": {
    label: "Alice Johnson",
    color: "hsl(var(--chart-1))",
  },
  "Bob Williams": {
    label: "Bob Williams",
    color: "hsl(var(--chart-2))",
  },
} satisfies ChartConfig;

type PerformanceChartProps = {
  data: any[];
};

export default function PerformanceChart({ data }: PerformanceChartProps) {
  return (
    <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
      <BarChart accessibilityLayer data={data}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="name"
          tickLine={false}
          tickMargin={10}
          axisLine={false}
          tickFormatter={(value) => value.slice(0, 3)}
        />
        <YAxis domain={[3, 5]}/>
        <Tooltip
            cursor={false}
            content={<ChartTooltipContent indicator="dot" />}
        />
        <Legend />
        <Bar dataKey="Alice Johnson" fill="var(--color-Alice Johnson)" radius={[4, 4, 0, 0]} />
        <Bar dataKey="Bob Williams" fill="var(--color-Bob Williams)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  )
}
