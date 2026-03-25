import { useState, useEffect } from 'react';
import { adminApi } from '@/lib/adminApi';
import { Search, ChevronLeft, ChevronRight, StickyNote, Shield } from 'lucide-react';
import { format } from 'date-fns';
import { Input } from '@/components/ui/input';

const AdminUsers = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [noteText, setNoteText] = useState('');
  const [addingNote, setAddingNote] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getUsers(page, search);
      setUsers(data.users);
      setTotal(data.total);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => { fetchUsers(); }, [page, search]);

  const handleAddNote = async () => {
    if (!selectedUser || !noteText.trim()) return;
    setAddingNote(true);
    try {
      await adminApi.addNote(selectedUser.id, noteText.trim());
      setNoteText('');
      // Refresh user data
      const data = await adminApi.getUsers(page, search);
      setUsers(data.users);
      const updated = data.users.find((u: any) => u.id === selectedUser.id);
      if (updated) setSelectedUser(updated);
    } catch (e) {
      console.error(e);
    }
    setAddingNote(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-display font-extrabold text-foreground">Users</h1>
        <span className="text-xs text-muted-foreground">{total} total</span>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search by email, name, or user ID..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          className="pl-10"
        />
      </div>

      {loading ? (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <div className="p-12 text-center text-muted-foreground">No users found</div>
      ) : (
        <div className="rounded-2xl border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-muted-foreground">User</th>
                <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Signed Up</th>
                <th className="text-right px-4 py-3 font-semibold text-muted-foreground">Cases</th>
                <th className="text-center px-4 py-3 font-semibold text-muted-foreground">Plan</th>
                <th className="text-center px-4 py-3 font-semibold text-muted-foreground">Roles</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((u) => (
                <tr
                  key={u.id}
                  className="hover:bg-muted/30 cursor-pointer transition-colors"
                  onClick={() => setSelectedUser(u)}
                >
                  <td className="px-4 py-3">
                    <p className="font-semibold text-foreground">{u.display_name || 'No name'}</p>
                    <p className="text-xs text-muted-foreground">{u.email || u.id.slice(0, 8)}</p>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {format(new Date(u.created_at), 'MMM d, yyyy')}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">{u.case_count}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                      u.is_premium ? 'bg-yellow-100 text-yellow-800' : 'bg-muted text-muted-foreground'
                    }`}>
                      {u.is_premium ? 'Premium' : 'Free'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    {u.roles?.includes('admin') && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary">admin</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setPage(Math.max(0, page - 1))}
          disabled={page === 0}
          className="flex items-center gap-1 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground disabled:opacity-30"
        >
          <ChevronLeft className="w-4 h-4" /> Previous
        </button>
        <span className="text-xs text-muted-foreground">Page {page + 1} of {Math.max(1, Math.ceil(total / 20))}</span>
        <button
          onClick={() => setPage(page + 1)}
          disabled={(page + 1) * 20 >= total}
          className="flex items-center gap-1 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground disabled:opacity-30"
        >
          Next <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* User detail drawer */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/40" onClick={() => setSelectedUser(null)} />
          <div className="relative w-full max-w-md bg-card border-l border-border h-full overflow-y-auto p-6 space-y-5">
            <button onClick={() => setSelectedUser(null)} className="text-xs text-muted-foreground hover:text-foreground">
              ← Close
            </button>

            <div>
              <h2 className="text-lg font-display font-extrabold text-foreground">{selectedUser.display_name || 'No name'}</h2>
              <p className="text-sm text-muted-foreground">{selectedUser.email || selectedUser.id}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-xl bg-muted/30">
                <p className="text-xs text-muted-foreground">Signed Up</p>
                <p className="font-semibold">{format(new Date(selectedUser.created_at), 'PPP')}</p>
              </div>
              <div className="p-3 rounded-xl bg-muted/30">
                <p className="text-xs text-muted-foreground">Cases</p>
                <p className="font-semibold">{selectedUser.case_count}</p>
              </div>
              <div className="p-3 rounded-xl bg-muted/30">
                <p className="text-xs text-muted-foreground">Plan</p>
                <p className="font-semibold">{selectedUser.is_premium ? 'Premium' : 'Free'}</p>
              </div>
              <div className="p-3 rounded-xl bg-muted/30">
                <p className="text-xs text-muted-foreground">User ID</p>
                <p className="font-mono text-xs break-all">{selectedUser.id}</p>
              </div>
            </div>

            {/* Roles */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1">
                <Shield className="w-3 h-3" /> Roles
              </p>
              <div className="flex gap-2 flex-wrap">
                {selectedUser.roles?.length > 0 ? (
                  selectedUser.roles.map((r: string) => (
                    <span key={r} className="px-2 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary">{r}</span>
                  ))
                ) : (
                  <span className="text-xs text-muted-foreground">No special roles</span>
                )}
              </div>
            </div>

            {/* Notes */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1">
                <StickyNote className="w-3 h-3" /> Admin Notes
              </p>
              {selectedUser.admin_notes?.length > 0 ? (
                <div className="space-y-2 mb-3">
                  {selectedUser.admin_notes.map((n: any) => (
                    <div key={n.id} className="p-3 rounded-xl bg-muted/30 text-sm">
                      <p>{n.note}</p>
                      <p className="text-xs text-muted-foreground mt-1">{format(new Date(n.created_at), 'PPp')}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground mb-3">No notes yet</p>
              )}

              <div className="flex gap-2">
                <Input
                  placeholder="Add a note..."
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  className="text-sm"
                />
                <button
                  onClick={handleAddNote}
                  disabled={addingNote || !noteText.trim()}
                  className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-50"
                >
                  {addingNote ? '...' : 'Add'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
