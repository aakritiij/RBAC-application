import React, { useState, useEffect } from 'react';
import axios from '../utils/axiosConfig';
import { ROLES, useAuthStore } from '../store/authStore'; // Import useAuthStore

const AdminDashboard = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('');
  
  // Get the current user's ID from the auth store
  const currentUserId = useAuthStore((state) => state.user?._id);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const { data } = await axios.get('/api/users');
      setUsers(data.data || data);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not fetch users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    // Prevent self-role change
    if (userId === currentUserId) {
      alert("You cannot change your own role.");
      return;
    }

    try {
      const { data } = await axios.put(`/api/users/${userId}/role`, {
        role: newRole,
      });
      
      // Update local state
      setUsers(
        users.map((user) =>
          user._id === userId ? { ...user, role: data.data.role } : user
        )
      );
      
      alert('Role updated successfully!');
    } catch (err) {
      alert('Failed to update role: ' + (err.response?.data?.message || 'Unknown error'));
    }
  };

  const handleStatusToggle = async (userId) => {
    // Prevent self-status toggle
    if (userId === currentUserId) {
      alert("You cannot change your own account status.");
      return;
    }
    
    try {
      const { data } = await axios.put(`/api/users/${userId}/status`);
      
      // Update local state
      setUsers(
        users.map((user) =>
          user._id === userId ? { ...user, isActive: data.data.isActive } : user
        )
      );
      
      alert(data.message || 'Status updated successfully!');
    } catch (err) {
      alert('Failed to update status: ' + (err.response?.data?.message || 'Unknown error'));
    }
  };

  const filteredUsers = users.filter(user => 
    user.email.toLowerCase().includes(filter.toLowerCase()) ||
    user.role.toLowerCase().includes(filter.toLowerCase())
  );

  if (loading) return <div className="text-center py-8">Loading users...</div>;
  
  if (error) return <div className="text-red-500 text-center py-8">{error}</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">User Management</h1>
        <input
          type="text"
          placeholder="Search users..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="bg-white shadow-md rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  User ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Current Role
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Change Role
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredUsers.map((user) => (
                <tr key={user._id} className={!user.isActive ? 'bg-gray-50 opacity-60' : ''}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {user.email}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {user.name || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-mono">
                    {user._id}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <span
                      className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        user.role === 'Admin'
                          ? 'bg-red-100 text-red-800'
                          : user.role === 'Editor'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-green-100 text-green-800'
                      }`}
                    >
                      {user.role}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span
                      className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        user.isActive
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {user.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <select
                      value={user.role}
                      onChange={(e) => handleRoleChange(user._id, e.target.value)}
                      // Disable select if it's the current user
                      disabled={user._id === currentUserId}
                      className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md disabled:opacity-50 disabled:bg-gray-100"
                    >
                      {Object.values(ROLES).map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <button
                      onClick={() => handleStatusToggle(user._id)}
                      // Disable button if it's the current user
                      disabled={user._id === currentUserId}
                      className={`px-3 py-1 text-white text-xs rounded ${
                        user.isActive
                          ? 'bg-red-500 hover:bg-red-600'
                          : 'bg-green-500 hover:bg-green-600'
                      } disabled:opacity-50 disabled:bg-gray-400 disabled:cursor-not-allowed`}
                    >
                      {user.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <h3 className="font-semibold text-blue-900 mb-2">Admin Panel Features:</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Change user roles (Admin, Editor, Viewer)</li>
          <li>• Activate/Deactivate user accounts</li>
          <li>• View all user details</li>
          <li>• Search and filter users</li>
        </ul>
      </div>
    </div>
  );
};

export default AdminDashboard;