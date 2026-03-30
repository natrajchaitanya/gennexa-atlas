import { useState } from 'react';
import { api } from '../../lib/api';

interface ChangeGroup {
  timestamp: string;
  fields: { field: string; old: any; new: any; changed_by: string }[];
}

export default function Changelog() {
  const [entityType, setEntityType] = useState('');
  const [entityId, setEntityId] = useState('');
  const [changes, setChanges] = useState<ChangeGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!entityType || !entityId) return;

    setLoading(true);
    setSearched(true);
    const res = await api.get(`/compliance/changelog?entity_type=${entityType}&entity_id=${entityId}`);
    if (res.success && res.data) {
      setChanges(res.data.changes || []);
    } else {
      setChanges([]);
    }
    setLoading(false);
  }

  function formatValue(val: any): string {
    if (val === null || val === undefined) return '(empty)';
    if (typeof val === 'object') return JSON.stringify(val, null, 2);
    return String(val);
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Changelog</h1>
      <p className="text-gray-500 mb-4 text-sm">View field-level change history for any entity. Side-by-side diff view.</p>

      {/* Search */}
      <form onSubmit={handleSearch} className="bg-white rounded-lg shadow p-4 mb-4 flex flex-wrap gap-3">
        <select
          value={entityType}
          onChange={(e) => setEntityType(e.target.value)}
          className="border rounded px-3 py-1.5 text-sm"
          required
        >
          <option value="">Select entity type</option>
          <option value="employee">Employee</option>
          <option value="department">Department</option>
          <option value="client">Client</option>
          <option value="vendor">Vendor</option>
          <option value="campaign">Campaign</option>
          <option value="tenant">Tenant</option>
          <option value="user">User</option>
        </select>
        <input
          type="text"
          placeholder="Entity ID (UUID)"
          value={entityId}
          onChange={(e) => setEntityId(e.target.value)}
          className="border rounded px-3 py-1.5 text-sm flex-1 min-w-[250px]"
          required
        />
        <button type="submit" className="bg-blue-600 text-white px-4 py-1.5 rounded text-sm hover:bg-blue-700">
          View Changes
        </button>
      </form>

      {/* Results */}
      {loading ? (
        <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">Loading...</div>
      ) : searched && changes.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">No changes found for this entity</div>
      ) : (
        <div className="space-y-4">
          {changes.map((group, i) => (
            <div key={i} className="bg-white rounded-lg shadow overflow-hidden">
              <div className="bg-gray-50 px-4 py-2 border-b">
                <span className="text-sm font-medium text-gray-700">
                  {new Date(group.timestamp).toLocaleString()}
                </span>
                {group.fields[0]?.changed_by && (
                  <span className="text-xs text-gray-400 ml-2">
                    by {group.fields[0].changed_by.slice(0, 8)}...
                  </span>
                )}
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left px-4 py-2 font-medium text-gray-500 w-1/5">Field</th>
                    <th className="text-left px-4 py-2 font-medium text-red-500 w-2/5 bg-red-50">Before</th>
                    <th className="text-left px-4 py-2 font-medium text-green-600 w-2/5 bg-green-50">After</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {group.fields.map((field, j) => (
                    <tr key={j}>
                      <td className="px-4 py-2 font-mono text-xs text-gray-700">{field.field}</td>
                      <td className="px-4 py-2 bg-red-50">
                        <pre className="text-xs text-red-700 whitespace-pre-wrap">{formatValue(field.old)}</pre>
                      </td>
                      <td className="px-4 py-2 bg-green-50">
                        <pre className="text-xs text-green-700 whitespace-pre-wrap">{formatValue(field.new)}</pre>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
