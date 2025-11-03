
"use client"

import * as React from "react"
import { Pie, PieChart, ResponsiveContainer, Cell, Tooltip } from "recharts"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltipContent,
} from "@/components/ui/chart"

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884d8", "#A43485", "#34A48A"];

interface DepartmentPieChartProps {
  data: { name: string; value: number }[];
}

export default function DepartmentPieChart({ data }: DepartmentPieChartProps) {
  const chartData = data.length > 0 ? data : [{ name: "No data", value: 1 }];
  return (
    <div className="w-full">
      <ChartContainer
        config={{}}
        className="mx-auto aspect-square h-[250px] sm:h-[300px]"
      >
        <PieChart>
          <Tooltip
            cursor={false}
            content={<ChartTooltipContent hideLabel />}
          />
          <Pie
            data={chartData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            outerRadius={100}
            innerRadius={70}
            fill="#8884d8"
            paddingAngle={5}
            strokeWidth={1}
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.name === "No data" ? "#E0E0E0" : COLORS[index % COLORS.length]} />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>
    </div>
  )
}

    