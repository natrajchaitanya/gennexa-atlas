export default function Dashboard() {
  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-sm text-gray-500">Phase</p>
          <p className="text-3xl font-bold">0.5</p>
          <p className="text-sm text-gray-400 mt-1">SaaS Scaffolding</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-sm text-gray-500">Compliance</p>
          <p className="text-3xl font-bold text-green-600">Active</p>
          <p className="text-sm text-gray-400 mt-1">DPDP + GDPR ready</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-sm text-gray-500">Breach Alerts</p>
          <p className="text-3xl font-bold text-gray-400">0</p>
          <p className="text-sm text-gray-400 mt-1">No active breaches</p>
        </div>
      </div>
    </div>
  );
}
