import { useState, useEffect } from 'react';
import { api } from '../../lib/api';

interface DataRequest {
  id: string;
  request_type: string;
  status: string;
  subject_user_id: string;
  reason: string | null;
  deadline_at: string;
  completed_at: string | null;
  created_at: string;
}

export default function DataRequests() {
  const [requests, setRequests] = useState<DataRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ request_type: 'access', subject_user_id: '', reason: '' });

  async function fetchRequests() {
    setLoading(true);
    const res = await api.get('/compliance/data-access-requests');
    if (res.success) setRequests(res.data || []);
    setLoading(false);
  }

  useEffect(() => { fetchRequests(); }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await api.post('/compliance/data-access-request', form);
    setShowForm(false);
    setForm({ request_type: 'access', subject_user_id: '', reason: '' });
    fetchRequests();
  }

  async function updateStatus(id: string, status: string) {
    await api.patch(`/compliance/data-access-requests/${id}`, { status });
    fetchRequests();
  }

  function daysRemaining(deadline: string): number {
    return Math.max(0, Math.ceil((new Date(deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
  }

  const statusColor: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-700',
    processing: 'bg-blue-100 text-blue-700',
    completed: 'bg-green-100 text-green-700',
    rejected: 'bg-red-100 text-red-700',
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Data Subject Requests</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700"
        >
          New Request
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-4 mb-4 flex flex-wrap gap-3">
          <select
            value={form.request_type}
            onChange={(e) => setForm({ ...form, request_type: e.target.value })}
            className="border rounded px-3 py-2 text-sm"
          >
            <option value="access">Access (view my data)</option>
            <option value="rectification">Rectification (correct data)</option>
            <option value="erasure">Erasure (delete data)</option>
            <option value="portability">Portability (export data)</option>
            <option value="restriction">Restriction (limit processing)</option>
          </select>
          <input
            type="text"
            placeholder="Subject User ID"
            value={form.subject_user_id}
            onChange={(e) => setForm({ ...form, subject_user_id: e.target.value })}
            className="border rounded px-3 py-2 text-sm flex-1 min-w-[250px]"
            required
          />
          <input
            type="text"
            placeholder="Reason (optional)"
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
            className="border rounded px-3 py-2 text-sm flex-1"
          />
          <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded text-sm">Submit</button>
        </form>
      )}

      {loading ? (
        <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">Loading...</div>
      ) : requests.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">No data requests</div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Type</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Subject</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Deadline</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Created</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {requests.map((req) => (
                <tr key={req.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 capitalize">{req.request_type}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusColor[req.status] || ''}`}>
                      {req.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{req.subject_user_id.slice(0, 8)}...</td>
                  <td className="px-4 py-3">
                    <span className={daysRemaining(req.deadline_at) <= 5 ? 'text-red-600 font-medium' : ''}>
                      {daysRemaining(req.deadline_at)}d remaining
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{new Date(req.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    {req.status === 'pending' && (
                      <button onClick={() => updateStatus(req.id, 'processing')} className="text-xs text-blue-600 hover:underline mr-2">
                        Process
                      </button>
                    )}
                    {req.status === 'processing' && (
                      <button onClick={() => updateStatus(req.id, 'completed')} className="text-xs text-green-600 hover:underline">
                        Complete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
