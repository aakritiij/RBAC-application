import React, { useEffect } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useNavigate,
} from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import ProtectedRoute from './components/ProtectedRoute';
import Can from './components/Can';

// Page Imports
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import AdminDashboard from './pages/AdminPage';
import UnauthorizedPage from './pages/UnauthorizedPage';
import EditorPage from './pages/EditorPage';
import AuditLogPage from './pages/AuditLogPage';

// Error Boundary Component
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100">
          <div className="bg-white p-8 rounded-lg shadow-md max-w-md">
            <h1 className="text-2xl font-bold text-red-600 mb-4">
              Something went wrong
            </h1>
            <p className="text-gray-700 mb-4">
              {this.state.error?.message || 'An unexpected error occurred'}
            </p>
            <button
              onClick={() => window.location.href = '/'}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Go to Home
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Main Layout Component
function AppLayout() {
  const user = useAuthStore((state) => state.user);
  const loading = useAuthStore((state) => state.loading);
  const logout = useAuthStore((state) => state.logout);
  
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
      // Force navigation even if logout fails
      navigate('/login');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <div className="text-xl font-semibold text-gray-700">Loading Application...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-white shadow-md">
        <div className="container mx-auto px-4 py-3 flex justify-between items-center">
          <Link to="/" className="text-xl font-bold text-blue-600 hover:text-blue-700">
            RBAC App
          </Link>
          
          <div className="flex items-center space-x-4">
            {user && (
              <>
                <Link 
                  to="/" 
                  className="text-gray-700 hover:text-blue-500 font-medium transition-colors"
                >
                  Home
                </Link>

                {/* Admin-only links */}
                <Can permission="users:manage">
                  <Link
                    to="/admin"
                    className="text-gray-700 hover:text-blue-500 font-medium transition-colors"
                  >
                    Admin Panel
                  </Link>
                </Can>

                <Can permission="audit:view">
                  <Link
                    to="/audit"
                    className="text-gray-700 hover:text-blue-500 font-medium transition-colors"
                  >
                    Audit Logs
                  </Link>
                </Can>

                {/* Editor and Admin links */}
                {(user.role === 'Admin' || user.role === 'Editor') && (
                  <Link
                    to="/editor"
                    className="text-gray-700 hover:text-blue-500 font-medium transition-colors"
                  >
                    Editor Area
                  </Link>
                )}

                <div className="flex items-center space-x-3 ml-4 pl-4 border-l border-gray-300">
                  <div className="text-sm">
                    <div className="text-gray-600">{user.email}</div>
                    <div className="text-xs">
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold ${
                          user.role === 'Admin'
                            ? 'bg-red-100 text-red-800'
                            : user.role === 'Editor'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-green-100 text-green-800'
                        }`}
                      >
                        {user.role}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="px-3 py-1.5 bg-red-500 text-white text-sm rounded hover:bg-red-600 transition-colors"
                  >
                    Logout
                  </button>
                </div>
              </>
            )}

            {!user && (
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  className="px-4 py-1.5 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-1.5 bg-green-500 text-white rounded hover:bg-green-600 transition-colors"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </nav>

      <main className="container mx-auto p-4 pb-12">
        <ErrorBoundary>
          <Routes>
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <HomePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute requiredPermission="users:manage">
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/audit"
              element={
                <ProtectedRoute requiredPermission="audit:view">
                  <AuditLogPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/editor"
              element={
                <ProtectedRoute requiredRole={['Admin', 'Editor']}>
                  <EditorPage />
                </ProtectedRoute>
              }
            />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />
            <Route path="*" element={
              <div className="text-center py-12">
                <h1 className="text-4xl font-bold text-gray-800 mb-4">404 - Page Not Found</h1>
                <Link to="/" className="text-blue-600 hover:text-blue-700">
                  Go back to home
                </Link>
              </div>
            } />
          </Routes>
        </ErrorBoundary>
      </main>

      {/* <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="container mx-auto px-4 py-6 text-center text-gray-600 text-sm">
          <p>© 2024 RBAC MERN Application - Role-Based Access Control Demo</p>
          <p className="mt-2">Built with Express, MongoDB, React & JWT</p>
        </div>
      </footer> */}
    </div>
  );
}

// App Entry Point
function App() {
  const verifyAuth = useAuthStore((state) => state.verifyAuth);

  useEffect(() => {
    verifyAuth();
  }, []); // Run once on mount

  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}

export default App;