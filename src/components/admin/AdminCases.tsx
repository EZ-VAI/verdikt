import { useState, useEffect } from 'react';
import { adminApi } from '@/lib/adminApi';
import { ChevronLeft, ChevronRight, Flag, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';

const AdminCases = () => {
  const [cases, setCases] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedCase, setSelectedCase] = useState<any | null>(null);
  const [flagReason, setFlagReason] = useState('');

  const fetchCases = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getCases(page, statusFilter);
      setCases(data.cases);
      setTotal(data.total);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => { fetchCases(); }, [page, statusFilter]);

  const handleFlag = async (caseId: string) => {
    try {
      await adminApi.flagCase(caseId, flagReason || 'review');
      setFlagReason('');
      fetchCases();
    } catch (e) {
      console.error(e);
    }
  };

  const handleResolve = async (flagId: string) => {
    try {
      await adminApi.resolveFlag(flagId);
      fetchCases();
    } catch (e) {
      console.error(e);
    }
  };

  const statusColors: Record<string, string> = {
    waiting: 'bg-yellow-100 text-yellow-800',
    ready: 'bg-blue-100 text-blue-800',
    judging: 'bg-purple-100 text-purple-800',
    judged: 'bg-green-100 text-green-800',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-display font-extrabold text-foreground">Cases</h1>
        <span className="text-xs text-muted-foreground">{total} total</span>
      </div>

      {/* Status filter */}
      <div className="flex gap-2">
        {['', 'waiting', 'ready', 'judging', 'judged'].map((s) => (
          <button
            key={s}
            onClick={() => { setStatusFilter(s); setPage(0); }}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              statusFilter === s
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:text-foreground'
            }`}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : cases.length === 0 ? (
        <div className="p-12 text-center text-muted-foreground">No cases found</div>
      ) : (
        <div className="space-y-3">
          {cases.map((c) => (
            <div
              key={c.id}
              className="p-4 rounded-2xl bg-card border border-border hover:border-primary/30 cursor-pointer transition-colors"
              onClick={() => setSelectedCase(c)}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${statusColors[c.status] || 'bg-muted text-muted-foreground'}`}>
                    {c.status}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-xs bg-muted text-muted-foreground">{c.mode}</span>
                  {c.flags?.length > 0 && (
                    <Flag className="w-3.5 h-3.5 text-destructive" />
                  )}
                </div>
                <span className="text-xs text-muted-foreground">{format(new Date(c.created_at), 'MMM d, HH:mm')}</span>
              </div>
              <p className="text-sm font-semibold text-foreground truncate">
                {c.topic || c.side_a_name + ' vs ' + c.side_b_name}
              </p>
              {c.side_a_percentage !== null && (
                <p className="text-xs text-muted-foreground mt-1">
                  {c.side_a_name}: {c.side_a_percentage}% — {c.side_b_name}: {c.side_b_percentage}%
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <button onClick={() => setPage(Math.max(0, page - 1))} disabled={page === 0}
          className="flex items-center gap-1 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground disabled:opacity-30">
          <ChevronLeft className="w-4 h-4" /> Previous
        </button>
        <span className="text-xs text-muted-foreground">Page {page + 1}</span>
        <button onClick={() => setPage(page + 1)} disabled={(page + 1) * 20 >= total}
          className="flex items-center gap-1 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground disabled:opacity-30">
          Next <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Detail drawer */}
      {selectedCase && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/40" onClick={() => setSelectedCase(null)} />
          <div className="relative w-full max-w-lg bg-card border-l border-border h-full overflow-y-auto p-6 space-y-5">
            <button onClick={() => setSelectedCase(null)} className="text-xs text-muted-foreground hover:text-foreground">← Close</button>

            <div>
              <h2 className="text-lg font-display font-extrabold text-foreground">
                {selectedCase.topic || 'Untitled Case'}
              </h2>
              <p className="text-xs text-muted-foreground">{selectedCase.id}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-xl bg-muted/30">
                <p className="text-xs text-muted-foreground">Status</p>
                <p className="font-semibold">{selectedCase.status}</p>
              </div>
              <div className="p-3 rounded-xl bg-muted/30">
                <p className="text-xs text-muted-foreground">Mode</p>
                <p className="font-semibold">{selectedCase.mode}</p>
              </div>
              <div className="p-3 rounded-xl bg-muted/30">
                <p className="text-xs text-muted-foreground">{selectedCase.side_a_name}</p>
                <p className="font-semibold">{selectedCase.side_a_percentage ?? '—'}%</p>
              </div>
              <div className="p-3 rounded-xl bg-muted/30">
                <p className="text-xs text-muted-foreground">{selectedCase.side_b_name}</p>
                <p className="font-semibold">{selectedCase.side_b_percentage ?? '—'}%</p>
              </div>
            </div>

            {/* Stories */}
            {selectedCase.side_a_story && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground mb-1">{selectedCase.side_a_name}'s Story</p>
                <p className="text-sm text-foreground bg-muted/30 p-3 rounded-xl whitespace-pre-wrap">{selectedCase.side_a_story}</p>
              </div>
            )}
            {selectedCase.side_b_story && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground mb-1">{selectedCase.side_b_name}'s Story</p>
                <p className="text-sm text-foreground bg-muted/30 p-3 rounded-xl whitespace-pre-wrap">{selectedCase.side_b_story}</p>
              </div>
            )}

            {/* Explanation */}
            {selectedCase.explanation && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground mb-1">Verdict</p>
                <p className="text-sm text-foreground bg-muted/30 p-3 rounded-xl whitespace-pre-wrap">{selectedCase.explanation}</p>
              </div>
            )}

            {/* Flags */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1">
                <Flag className="w-3 h-3" /> Content Flags
              </p>
              {selectedCase.flags?.length > 0 ? (
                <div className="space-y-2 mb-3">
                  {selectedCase.flags.map((f: any) => (
                    <div key={f.id} className="flex items-center gap-2 p-2 rounded-lg bg-muted/30">
                      <span className={`text-xs font-semibold ${f.status === 'resolved' ? 'text-green-600' : 'text-destructive'}`}>
                        {f.status}
                      </span>
                      <span className="text-xs text-muted-foreground flex-1">{f.reason}</span>
                      {f.status === 'pending' && (
                        <button onClick={() => handleResolve(f.id)}
                          className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-green-100 text-green-800 hover:bg-green-200">
                          <CheckCircle className="w-3 h-3" /> Resolve
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground mb-3">No flags</p>
              )}

              <div className="flex gap-2">
                <input
                  value={flagReason}
                  onChange={(e) => setFlagReason(e.target.value)}
                  placeholder="Flag reason..."
                  className="flex-1 px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
                <button
                  onClick={() => handleFlag(selectedCase.id)}
                  className="px-4 py-2 rounded-lg bg-destructive text-destructive-foreground text-xs font-semibold"
                >
                  Flag
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCases;
