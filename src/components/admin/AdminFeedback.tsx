import { useState, useEffect } from 'react';
import { adminApi } from '@/lib/adminApi';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';

const AdminFeedback = () => {
  const [feedback, setFeedback] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    adminApi.getFeedback(page)
      .then((data) => { setFeedback(data.feedback); setTotal(data.total); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [page]);

  const ratingEmoji = (r: number) => {
    if (r >= 5) return '😍';
    if (r >= 4) return '😊';
    if (r >= 3) return '😐';
    if (r >= 2) return '😕';
    return '😞';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-display font-extrabold text-foreground">Feedback</h1>
        <span className="text-xs text-muted-foreground">{total} total</span>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : feedback.length === 0 ? (
        <div className="p-12 text-center text-muted-foreground">No feedback yet</div>
      ) : (
        <div className="space-y-3">
          {feedback.map((f) => (
            <div key={f.id} className="p-4 rounded-2xl bg-card border border-border">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-2xl">{ratingEmoji(f.rating)}</span>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-foreground">Rating: {f.rating}/5</p>
                  <p className="text-xs text-muted-foreground">{format(new Date(f.created_at), 'PPp')}</p>
                </div>
                <span className="text-xs text-muted-foreground font-mono">{f.case_id.slice(0, 8)}</span>
              </div>
              {f.suggestion && (
                <p className="text-sm text-foreground bg-muted/30 p-3 rounded-xl">{f.suggestion}</p>
              )}
            </div>
          ))}
        </div>
      )}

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
    </div>
  );
};

export default AdminFeedback;
