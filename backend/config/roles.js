export const ROLES = {
  Admin: 'Admin',
  Editor: 'Editor',
  Viewer: 'Viewer',
};

// Comprehensive permission matrix
export const permissions = {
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
  [ROLES.Viewer]: [
    'posts:read',
  ],
};

// Helper function to check if a role has a specific permission
export const roleHasPermission = (role, permission) => {
  if (!permissions[role]) {
    return false;
  }
  
  // Admin has all permissions
  if (role === ROLES.Admin) {
    return true;
  }
  
  // Handle array of permissions (OR logic)
  if (Array.isArray(permission)) {
    return permission.some(perm => permissions[role].includes(perm));
  }
  
  return permissions[role].includes(permission);
};

// Get all permissions for a role
export const getPermissionsForRole = (role) => {
  return permissions[role] || [];
};