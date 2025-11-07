import { create } from 'zustand';
import axios from '../utils/axiosConfig';

// Role and permission constants
export const ROLES = {
  Admin: 'Admin',
  Editor: 'Editor',
  Viewer: 'Viewer',
};

// Permission matrix
const permissions = {
  [ROLES.Admin]: [
    'posts:create',
    'posts:read',
    'posts:update',
    'posts:delete',
    'users:manage',
    'users:read',
    'audit:read',
  ],
  [ROLES.Editor]: [
    'posts:create',
    'posts:read',
    'posts:update_own',
    'posts:delete_own',
  ],
  [ROLES.Viewer]: ['posts:read'],
};

// Helper function to check permissions
export const checkPermission = (userRole, permission) => {
  if (!userRole) return false;

  // Admin can do anything
  if (userRole === ROLES.Admin) return true;

  const userPermissions = permissions[userRole] || [];

  // Handle array of permissions (OR logic)
  if (Array.isArray(permission)) {
    return permission.some(perm => userPermissions.includes(perm));
  }

  return userPermissions.includes(permission);
};

// Helper to check ownership
export const checkOwnership = (userId, resourceOwnerId) => {
  if (!userId || !resourceOwnerId) return false;
  return userId.toString() === resourceOwnerId.toString();
};

export const useAuthStore = create((set, get) => ({
  user: null,
  loading: true,
  error: null,

  login: async (email, password) => {
    try {
      set({ loading: true, error: null });
      const { data } = await axios.post('/api/auth/login', { email, password });
      set({ user: data.data, loading: false, error: null });
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Login failed';
      set({ loading: false, error: errorMessage });
      throw error;
    }
  },

  register: async (email, password, name) => {
    try {
      set({ loading: true, error: null });
      const { data } = await axios.post('/api/auth/register', { 
        email, 
        password,
        name 
      });
      set({ user: data.data, loading: false, error: null });
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Registration failed';
      set({ loading: false, error: errorMessage });
      throw error;
    }
  },

  logout: async () => {
    try {
      await axios.post('/api/auth/logout');
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      set({ user: null, loading: false, error: null });
    }
  },

  verifyAuth: async () => {
    try {
      const { data } = await axios.get('/api/auth/me');
      set({ user: data.data, loading: false, error: null });
    } catch (error) {
      // Try to refresh token
      if (error.response?.status === 401) {
        try {
          const { data } = await axios.post('/api/auth/refresh');
          set({ user: data.data, loading: false, error: null });
        } catch (refreshError) {
          set({ user: null, loading: false, error: null });
        }
      } else {
        set({ user: null, loading: false, error: null });
      }
    }
  },

  clearError: () => set({ error: null }),

  // Helper methods
  hasPermission: (permission) => {
    const { user } = get();
    if (!user) return false;
    return checkPermission(user.role, permission);
  },

  isAdmin: () => {
    const { user } = get();
    return user?.role === ROLES.Admin;
  },

  isEditor: () => {
    const { user } = get();
    return user?.role === ROLES.Editor;
  },

  isViewer: () => {
    const { user } = get();
    return user?.role === ROLES.Viewer;
  },
}));