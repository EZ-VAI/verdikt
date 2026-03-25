import { useState, useEffect } from 'react';
import { adminApi } from '@/lib/adminApi';
import { Users, Gavel, MessageSquare, Activity, Zap, TrendingUp } from 'lucide-react';
import { format } from 'date-fns';

interface OverviewData {
  totalUsers: number;
  totalCases: number;
  totalVerdicts: number;
  totalLiveSessions: number;
  todayCases: number;
  todayActiveUsers: number;
  apiCallsByFunction: Record<string, number>;
  recentFeedback: any[];
}

const StatCard = ({ icon: Icon, label, value, sub }: { icon: any; label: string; value: string | number; sub?: string }) => (
  <div className="p-5 rounded-2xl bg-card border border-border">
    <div className="flex items-center gap-3 mb-3">
      <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
        <Icon className="w-4 h-4 text-primary" />
      </div>
      <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{label}</span>
    </div>
    <p className="text-3xl font-display font-extrabold text-foreground">{value}</p>
    {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
  </div>
);

const AdminOverview = () => {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi.getOverview()
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-display font-extrabold text-foreground">Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-32 rounded-2xl bg-muted animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center">
        <p className="text-destructive font-semibold">{error}</p>
      </div>
    );
  }

  if (!data) return null;

  const totalApiCalls = Object.values(data.apiCallsByFunction).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-display font-extrabold text-foreground">Dashboard</h1>
        <p className="text-xs text-muted-foreground">{format(new Date(), 'PPP')}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard icon={Users} label="Total Users" value={data.totalUsers} sub={`${data.todayActiveUsers} active today`} />
        <StatCard icon={Gavel} label="Total Cases" value={data.totalCases} sub={`${data.todayCases} created today`} />
        <StatCard icon={TrendingUp} label="Verdicts Generated" value={data.totalVerdicts} />
        <StatCard icon={Activity} label="Live Sessions" value={data.totalLiveSessions} />
        <StatCard icon={Zap} label="API Calls (recent)" value={totalApiCalls} />
        <StatCard icon={MessageSquare} label="Feedback" value={data.recentFeedback.length} sub="latest entries" />
      </div>

      {/* API calls breakdown */}
      <div className="rounded-2xl bg-card border border-border p-5">
        <h2 className="text-sm font-display font-extrabold text-foreground mb-4">API Calls by Function</h2>
        <div className="space-y-2">
          {Object.entries(data.apiCallsByFunction)
            .sort(([, a], [, b]) => b - a)
            .map(([fn, count]) => (
              <div key={fn} className="flex items-center gap-3">
                <span className="text-xs font-mono text-muted-foreground w-36 truncate">{fn}</span>
                <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary/60"
                    style={{ width: `${(count / totalApiCalls) * 100}%` }}
                  />
                </div>
                <span className="text-xs font-semibold text-foreground w-12 text-right">{count}</span>
              </div>
            ))}
        </div>
      </div>

      {/* Recent feedback */}
      {data.recentFeedback.length > 0 && (
        <div className="rounded-2xl bg-card border border-border p-5">
          <h2 className="text-sm font-display font-extrabold text-foreground mb-4">Recent Feedback</h2>
          <div className="space-y-3">
            {data.recentFeedback.map((f: any) => (
              <div key={f.id} className="flex items-start gap-3 p-3 rounded-xl bg-muted/30">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                  {f.rating}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-muted-foreground">{format(new Date(f.created_at), 'PPp')}</p>
                  {f.suggestion && (
                    <p className="text-sm text-foreground mt-1">{f.suggestion}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminOverview;
