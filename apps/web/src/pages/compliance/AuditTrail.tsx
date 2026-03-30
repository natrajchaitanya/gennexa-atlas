import { useState, useEffect } from 'react';
import { api } from '../../lib/api';

interface VaultEvent {
  id: string;
  event_type: string;
  entity_type: string;
  entity_id: string;
  action: string;
  actor_id: string;
  payload: any;
  created_at: string;
}

export default function AuditTrail() {
  const [events, setEvents] = useState<VaultEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState({
    event_type: '',
    entity_type: '',
    search: '',
    from: '',
    to: '',
  });

  async function fetchEvents() {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), per_page: '50' });
    if (filters.event_type) params.set('event_type', filters.event_type);
    if (filters.entity_type) params.set('entity_type', filters.entity_type);
    if (filters.search) params.set('search', filters.search);
    if (filters.from) params.set('from', filters.from);
    if (filters.to) params.set('to', filters.to);

    const res = await api.get(`/compliance/audit-trail?${params}`);
    if (res.success) {
      setEvents(res.data || []);
      setTotalPages(res.meta?.total_pages || 1);
    }
    setLoading(false);
  }

  useEffect(() => { fetchEvents(); }, [page]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    fetchEvents();
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Audit Trail</h1>

      {/* Filters */}
      <form onSubmit={handleSearch} className="bg-white rounded-lg shadow p-4 mb-4 flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="Search actions..."
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          className="border rounded px-3 py-1.5 text-sm flex-1 min-w-[200px]"
        />
        <select
          value={filters.event_type}
          onChange={(e) => setFilters({ ...filters, event_type: e.target.value })}
          className="border rounded px-3 py-1.5 text-sm"
        >
          <option value="">All event types</option>
          <option value="admin">Admin</option>
          <option value="compliance">Compliance</option>
          <option value="security">Security</option>
          <option value="billing">Billing</option>
          <option value="fraud_check">Fraud Check</option>
        </select>
        <input
          type="date"
          value={filters.from}
          onChange={(e) => setFilters({ ...filters, from: e.target.value })}
          className="border rounded px-3 py-1.5 text-sm"
        />
        <input
          type="date"
          value={filters.to}
          onChange={(e) => setFilters({ ...filters, to: e.target.value })}
          className="border rounded px-3 py-1.5 text-sm"
        />
        <button type="submit" className="bg-blue-600 text-white px-4 py-1.5 rounded text-sm hover:bg-blue-700">
          Search
        </button>
      </form>

      {/* Events table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading...</div>
        ) : events.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No audit events found</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Timestamp</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Type</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Action</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Entity</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Actor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {events.map((event) => (
                <tr key={event.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-600">
                    {new Date(event.created_at).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                      event.event_type === 'security' ? 'bg-red-100 text-red-700' :
                      event.event_type === 'compliance' ? 'bg-purple-100 text-purple-700' :
                      event.event_type === 'billing' ? 'bg-green-100 text-green-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {event.event_type}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{event.action}</td>
                  <td className="px-4 py-3 text-gray-600">{event.entity_type} / {event.entity_id?.slice(0, 8)}...</td>
                  <td className="px-4 py-3 text-gray-500 font-mono text-xs">{event.actor_id?.slice(0, 8) || '—'}...</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-between items-center px-4 py-3 border-t">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="text-sm text-blue-600 disabled:text-gray-300"
            >
              Previous
            </button>
            <span className="text-sm text-gray-500">Page {page} of {totalPages}</span>
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
              className="text-sm text-blue-600 disabled:text-gray-300"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
