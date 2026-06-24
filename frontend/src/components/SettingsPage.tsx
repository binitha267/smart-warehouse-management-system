import { useAuth } from '../context/AuthContext';

export default function SettingsPage() {
  const { user, logout } = useAuth();

  return (
    <div className="bg-white p-6 rounded shadow">
      <h2 className="font-display text-xl font-bold">
        Settings
      </h2>

      {user && (
        <div className="mt-4 text-sm space-y-2">
          <p>
            <strong>Name:</strong> {user.name}
          </p>

          <p>
            <strong>Email:</strong> {user.email}
          </p>

          <p>
            <strong>Role:</strong> {user.role}
          </p>
        </div>
      )}

      <div className="mt-6">
        <button
          onClick={logout}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Switch Account
        </button>
      </div>
    </div>
  );
}
