
"use client"

import { Line, LineChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts"
import { ChartTooltipContent, ChartContainer, type ChartConfig } from "@/components/ui/chart"

const chartConfig = {
  salary: {
    label: "Salary",
    color: "hsl(var(--chart-1))",
  },
  bonus: {
    label: "Bonus",
    color: "hsl(var(--chart-2))",
  },
} satisfies ChartConfig;

type SalaryLineChartProps = {
  data: any[];
};

export default function SalaryLineChart({ data }: SalaryLineChartProps) {
  return (
    <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
      <LineChart accessibilityLayer data={data}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="name"
          tickLine={false}
          tickMargin={10}
          axisLine={false}
        />
        <YAxis />
        <Tooltip
            cursor={true}
            content={<ChartTooltipContent indicator="dot" />}
        />
        <Legend />
        <Line dataKey="salary" type="monotone" stroke="var(--color-salary)" strokeWidth={2} dot={false} />
        <Line dataKey="bonus" type="monotone" stroke="var(--color-bonus)" strokeWidth={2} dot={false} />
      </LineChart>
    </ChartContainer>
  )
}
