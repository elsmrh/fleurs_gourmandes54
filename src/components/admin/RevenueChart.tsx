"use client"

import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"

interface RevenueChartProps {
  data: {
    month: string
    ca: number
  }[]
}

export default function RevenueChart({ data }: RevenueChartProps) {
  return (
    <div className="w-full h-[290px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="revenueAreaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#db2777" stopOpacity={0.16} />
              <stop offset="100%" stopColor="#db2777" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="#EFE4E6" />
          <XAxis
            dataKey="month"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "#78716c", fontSize: 12 }}
            dy={10}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: "#a8a29e", fontSize: 12 }}
            tickFormatter={(value) => `${value} €`}
          />
          <Tooltip
            cursor={{ stroke: "#E8CBD3", strokeWidth: 1, strokeDasharray: "3 3" }}
            contentStyle={{
              backgroundColor: "#ffffff",
              borderRadius: "14px",
              border: "1px solid #EFE4E6",
              boxShadow: "0 10px 28px -8px rgba(24, 16, 20, 0.10)",
              padding: "10px 14px",
              fontSize: "13px",
            }}
            formatter={(value) => [`${Number(value ?? 0).toLocaleString("fr-FR")} €`, "Chiffre d'affaires"]}
            labelStyle={{ color: "#44403c", fontWeight: 600, marginBottom: "4px" }}
            itemStyle={{ color: "#be185d", fontWeight: 600 }}
          />
          <Area
            type="monotone"
            dataKey="ca"
            stroke="#db2777"
            strokeWidth={2.5}
            fill="url(#revenueAreaGradient)"
            dot={{ fill: "#ffffff", strokeWidth: 2, r: 3.5, stroke: "#db2777" }}
            activeDot={{ r: 5.5, fill: "#db2777", stroke: "#fce7f3", strokeWidth: 4 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

