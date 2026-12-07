"use client";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const AXIS = { fontSize: 11, fill: "#85818e" };
const TIP = { fontSize: 12, borderRadius: 8, border: "1px solid #eeeaf2" };

export function ScoreLine({ data, height = 220 }: { data: { label: string; score: number }[]; height?: number }) {
  if (data.length === 0) return <p className="state-message">Aucune évaluation pour le moment.</p>;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
        <CartesianGrid stroke="#eeeaf2" strokeDasharray="3 3" />
        <XAxis dataKey="label" tick={AXIS} /><YAxis domain={[0, 10]} tick={AXIS} />
        <Tooltip contentStyle={TIP} formatter={(v: number) => [`${v}/10`, "Note"]} />
        <Line type="monotone" dataKey="score" stroke="#9200ad" strokeWidth={2.5} dot={{ r: 3.5 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function Bars({ data, xKey, series, height = 220 }: { data: Record<string, string | number>[]; xKey: string; series: { key: string; name: string; color: string }[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
        <CartesianGrid stroke="#eeeaf2" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey={xKey} tick={AXIS} /><YAxis tick={AXIS} allowDecimals={false} />
        <Tooltip contentStyle={TIP} />
        {series.map((s) => <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} radius={[4, 4, 0, 0]} />)}
      </BarChart>
    </ResponsiveContainer>
  );
}
