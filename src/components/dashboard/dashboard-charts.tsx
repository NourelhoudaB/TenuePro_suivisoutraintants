'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

interface DashboardChartsProps {
  onTimeData: { name: string; deliveryScore: number; qualityScore: number }[];
  defectTrendData: { label: string; defectRate: number }[];
  loadVsCapacityData: { name: string; load: number; weeklyCapacity: number }[];
}

export function DashboardCharts({
  onTimeData,
  defectTrendData,
  loadVsCapacityData,
}: DashboardChartsProps) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* 1. On-time delivery & quality by subcontractor */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Performance par sous-traitant (%)</CardTitle>
          <CardDescription>Taux de livraison à temps vs score qualité</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={onTimeData} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="deliveryScore" name="Livraison à temps" fill="#DC2626" radius={[4, 4, 0, 0]} />
                <Bar dataKey="qualityScore" name="Qualité" fill="#111827" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* 2. Defect rate trend */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Évolution du taux de défauts (%)</CardTitle>
          <CardDescription>Contrôles qualité AQL récents</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={defectTrendData} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="defectRate"
                  name="Taux de défauts (%)"
                  stroke="#DC2626"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* 3. Load vs Weekly Capacity */}
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="text-base">Charge active vs Capacité hebdomadaire (pièces)</CardTitle>
          <CardDescription>
            Comparaison des quantités en cours par rapport à la capacité sur 6 jours ouvrés
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={loadVsCapacityData} margin={{ top: 5, right: 10, left: -5, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="load" name="Charge active (pièces)" fill="#DC2626" radius={[4, 4, 0, 0]} />
                <Bar dataKey="weeklyCapacity" name="Capacité / semaine" fill="#9CA3AF" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
