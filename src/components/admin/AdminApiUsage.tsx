import { useState, useEffect } from 'react';
import { adminApi } from '@/lib/adminApi';
import { format } from 'date-fns';

const AdminApiUsage = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [days, setDays] = useState(7);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    adminApi.getApiUsage(days)
      .then((data) => setLogs(data.logs))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [days]);

  // Aggregate by function
  const byFunction: Record<string, { count: number; models: Record<string, number> }> = {};
  logs.forEach((l) => {
    if (!byFunction[l.function_name]) byFunction[l.function_name] = { count: 0, models: {} };
    byFunction[l.function_name].count++;
    if (l.model) {
      byFunction[l.function_name].models[l.model] = (byFunction[l.function_name].models[l.model] || 0) + 1;
    }
  });

  // Aggregate by day
  const byDay: Record<string, number> = {};
  logs.forEach((l) => {
    const day = format(new Date(l.created_at), 'MMM d');
    byDay[day] = (byDay[day] || 0) + 1;
  });

  const totalCalls = logs.length;
  const sortedFunctions = Object.entries(byFunction).sort(([, a], [, b]) => b.count - a.count);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-display font-extrabold text-foreground">API Usage</h1>
        <div className="flex gap-2">
          {[7, 14, 30].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                days === d ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* Summary */}
          <div className="p-5 rounded-2xl bg-card border border-border">
            <p className="text-3xl font-display font-extrabold text-foreground">{totalCalls}</p>
            <p className="text-xs text-muted-foreground">total AI calls in the last {days} days</p>
          </div>

          {/* Daily breakdown */}
          <div className="rounded-2xl bg-card border border-border p-5">
            <h2 className="text-sm font-display font-extrabold text-foreground mb-4">Daily Breakdown</h2>
            <div className="space-y-2">
              {Object.entries(byDay).map(([day, count]) => (
                <div key={day} className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground w-16">{day}</span>
                  <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary/60"
                      style={{ width: `${(count / Math.max(...Object.values(byDay))) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-foreground w-10 text-right">{count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* By function */}
          <div className="rounded-2xl bg-card border border-border p-5">
            <h2 className="text-sm font-display font-extrabold text-foreground mb-4">By Function</h2>
            <div className="space-y-4">
              {sortedFunctions.map(([fn, data]) => (
                <div key={fn}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-semibold text-foreground">{fn}</span>
                    <span className="text-xs font-semibold text-muted-foreground">{data.count}</span>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {Object.entries(data.models).map(([model, count]) => (
                      <span key={model} className="px-2 py-0.5 rounded-full text-[10px] bg-muted text-muted-foreground">
                        {model.split('/').pop()}: {count}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminApiUsage;
