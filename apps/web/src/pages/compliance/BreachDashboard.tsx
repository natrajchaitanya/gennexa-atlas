import { useState, useEffect } from 'react';
import { api } from '../../lib/api';

interface Breach {
  id: string;
  title: string;
  description: string;
  severity: string;
  status: string;
  detected_at: string;
  notification_deadline: string;
  notified_at: string | null;
  resolved_at: string | null;
  affected_users_count: number;
  hours_remaining: number;
  is_overdue: boolean;
}

export default function BreachDashboard() {
  const [breaches, setBreaches] = useState<Breach[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', severity: 'medium', affected_users_count: 0 });

  async function fetchBreaches() {
    setLoading(true);
    const res = await api.get('/compliance/breaches');
    if (res.success) setBreaches(res.data || []);
    setLoading(false);
  }

  useEffect(() => { fetchBreaches(); }, []);

  async function handleReport(e: React.FormEvent) {
    e.preventDefault();
    await api.post('/compliance/breaches', form);
    setShowForm(false);
    setForm({ title: '', description: '', severity: 'medium', affected_users_count: 0 });
    fetchBreaches();
  }

  async function updateStatus(id: string, status: string) {
    await api.patch(`/compliance/breaches/${id}`, { status });
    fetchBreaches();
  }

  const severityColor: Record<string, string> = {
    low: 'bg-yellow-100 text-yellow-800',
    medium: 'bg-orange-100 text-orange-800',
    high: 'bg-red-100 text-red-800',
    critical: 'bg-red-200 text-red-900',
  };

  const statusColor: Record<string, string> = {
    detected: 'bg-red-100 text-red-700',
    investigating: 'bg-orange-100 text-orange-700',
    contained: 'bg-blue-100 text-blue-700',
    notified: 'bg-purple-100 text-purple-700',
    resolved: 'bg-green-100 text-green-700',
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Breach Notifications</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-red-600 text-white px-4 py-2 rounded text-sm hover:bg-red-700"
        >
          Report Breach
        </button>
      </div>

      {/* Report form */}
      {showForm && (
        <form onSubmit={handleReport} className="bg-white rounded-lg shadow p-4 mb-4 space-y-3">
          <input
            type="text"
            placeholder="Breach title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full border rounded px-3 py-2 text-sm"
            required
          />
          <textarea
            placeholder="Description of the breach..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full border rounded px-3 py-2 text-sm"
            rows={3}
            required
          />
          <div className="flex gap-3">
            <select
              value={form.severity}
              onChange={(e) => setForm({ ...form, severity: e.target.value })}
              className="border rounded px-3 py-2 text-sm"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
            <input
              type="number"
              placeholder="Affected users"
              value={form.affected_users_count}
              onChange={(e) => setForm({ ...form, affected_users_count: parseInt(e.target.value) || 0 })}
              className="border rounded px-3 py-2 text-sm w-40"
            />
            <button type="submit" className="bg-red-600 text-white px-4 py-2 rounded text-sm hover:bg-red-700">
              Submit Report
            </button>
          </div>
        </form>
      )}

      {/* Breach list */}
      {loading ? (
        <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">Loading...</div>
      ) : breaches.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">No breach notifications</div>
      ) : (
        <div className="space-y-3">
          {breaches.map((breach) => (
            <div key={breach.id} className={`bg-white rounded-lg shadow p-4 border-l-4 ${
              breach.is_overdue ? 'border-red-500' : breach.status === 'resolved' ? 'border-green-500' : 'border-orange-400'
            }`}>
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold text-gray-900">{breach.title}</h3>
                  <p className="text-sm text-gray-500 mt-1">{breach.description}</p>
                </div>
                <div className="flex gap-2">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${severityColor[breach.severity] || ''}`}>
                    {breach.severity}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusColor[breach.status] || ''}`}>
                    {breach.status}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-4 text-xs text-gray-500">
                <span>Detected: {new Date(breach.detected_at).toLocaleString()}</span>
                <span>Affected users: {breach.affected_users_count}</span>
                {breach.status !== 'resolved' && breach.status !== 'notified' && (
                  <span className={`font-medium ${breach.is_overdue ? 'text-red-600' : 'text-orange-600'}`}>
                    {breach.is_overdue ? 'OVERDUE — notify immediately' : `${breach.hours_remaining}h remaining to notify`}
                  </span>
                )}
              </div>

              {/* Status progression buttons */}
              {breach.status !== 'resolved' && (
                <div className="mt-3 flex gap-2">
                  {breach.status === 'detected' && (
                    <button onClick={() => updateStatus(breach.id, 'investigating')} className="text-xs bg-orange-100 text-orange-700 px-3 py-1 rounded hover:bg-orange-200">
                      Start Investigation
                    </button>
                  )}
                  {breach.status === 'investigating' && (
                    <button onClick={() => updateStatus(breach.id, 'contained')} className="text-xs bg-blue-100 text-blue-700 px-3 py-1 rounded hover:bg-blue-200">
                      Mark Contained
                    </button>
                  )}
                  {(breach.status === 'contained' || breach.is_overdue) && (
                    <button onClick={() => updateStatus(breach.id, 'notified')} className="text-xs bg-purple-100 text-purple-700 px-3 py-1 rounded hover:bg-purple-200">
                      Mark Notified
                    </button>
                  )}
                  {breach.status === 'notified' && (
                    <button onClick={() => updateStatus(breach.id, 'resolved')} className="text-xs bg-green-100 text-green-700 px-3 py-1 rounded hover:bg-green-200">
                      Resolve
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
