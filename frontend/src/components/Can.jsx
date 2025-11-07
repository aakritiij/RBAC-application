import { useAuthStore, checkPermission } from '../store/authStore';
import { useMemo, useCallback } from 'react';

/**
 * Component that conditionally renders children based on user permissions
 * @param {string|string[]} permission - Required permission(s)
 * @param {function} checkOwner - Optional ownership check function
 * @param {React.ReactNode} children - Content to render if authorized
 * @param {React.ReactNode} fallback - Optional content to render if not authorized
 */
const Can = ({ permission, checkOwner, children, fallback = null }) => {
  const user = useAuthStore((state) => state.user);
  
  // Memoize permission check
  const hasPermission = useMemo(() => {
    if (!user || !user.role) return false;
    
    let permitted = checkPermission(user.role, permission);
    
    // If it's an 'own' permission, also check ownership
    if (permitted && typeof permission === 'string' && permission.endsWith('_own')) {
      if (checkOwner) {
        permitted = checkOwner();
      }
    }
    
    return permitted;
  }, [user?.role, permission, checkOwner]);
  
  if (!hasPermission) {
    return fallback;
  }
  
  return <>{children}</>;
};

export default Can;