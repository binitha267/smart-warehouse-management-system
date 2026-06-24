import { useEffect, useState } from 'react';
import axios from 'axios';

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);

  const loadUsers = async () => {
    const res = await axios.get(
      'http://localhost:4002/users'
    );

    setUsers(res.data);
  };

  const updateRole = async (
    id: number,
    role: string
  ) => {
    await axios.patch(
      `http://localhost:4002/users/${id}/role`,
      { role }
    );

    loadUsers();
  };

  const deleteUser = async (
    id: number
  ) => {
    if (
      !window.confirm(
        'Delete this user?'
      )
    ) {
      return;
    }

    await axios.delete(
      `http://localhost:4002/users/${id}`
    );

    loadUsers();
  };

  useEffect(() => {
    loadUsers();
  }, []);

  return (
    <div className="bg-white rounded p-6">
      <h2 className="text-2xl font-bold mb-4">
        User Management
      </h2>

      <table className="w-full border">
        <thead>
          <tr className="bg-gray-100">
            <th className="border p-2">
              ID
            </th>
            <th className="border p-2">
              Name
            </th>
            <th className="border p-2">
              Email
            </th>
            <th className="border p-2">
              Role
            </th>
            <th className="border p-2">
              Actions
            </th>
          </tr>
        </thead>

        <tbody>
          {users.map((user) => (
            <tr key={user.id}>
              <td className="border p-2">
                {user.id}
              </td>

              <td className="border p-2">
                {user.name}
              </td>

              <td className="border p-2">
                {user.email}
              </td>

              <td className="border p-2">
                <select
                  value={user.role}
                  onChange={(e) =>
                    updateRole(
                      user.id,
                      e.target.value
                    )
                  }
                  className="border rounded px-2 py-1"
                >
                  <option value="OWNER">
                    OWNER
                  </option>
                  <option value="MANAGER">
                    MANAGER
                  </option>
                  <option value="STAFF">
                    STAFF
                  </option>
                  <option value="CUSTOMER">
                    CUSTOMER
                  </option>
                </select>
              </td>

              <td className="border p-2">
                <button
                  onClick={() =>
                    deleteUser(user.id)
                  }
                  className="bg-red-500 text-white px-3 py-1 rounded"
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
