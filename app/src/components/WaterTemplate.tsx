import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { demoWater } from '@/lib/reportTemplates';

// Water report: planned against applied water per system, from flow meter data (demo values).
export default function WaterTemplate() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Water report (demo)</CardTitle>
        <CardDescription>
          {demoWater.source} · data until {demoWater.dataUntil} · report {demoWater.reportDate}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th className="py-2 pr-3 font-medium">System</th>
              <th className="py-2 pr-3 font-medium">Planned (m3/ha)</th>
              <th className="py-2 pr-3 font-medium">Applied (m3/ha)</th>
              <th className="py-2 font-medium">Difference</th>
            </tr>
          </thead>
          <tbody>
            {demoWater.systems.map(s => {
              const diff = s.applied - s.plan;
              return (
                <tr key={s.system} className="border-b last:border-0">
                  <td className="py-2 pr-3">{s.system}</td>
                  <td className="py-2 pr-3">{s.plan}</td>
                  <td className="py-2 pr-3">{s.applied}</td>
                  <td className="py-2"><Badge variant="outline">{diff > 0 ? '+' : ''}{diff}</Badge></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="text-sm text-muted-foreground">Note from the report author: {demoWater.note}</p>
      </CardContent>
    </Card>
  );
}
