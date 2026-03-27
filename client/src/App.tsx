import { BrowserRouter, Routes, Route, NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { ReportPage } from './pages/ReportPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { MyReportsPage } from './pages/MyReportsPage';
import { BugReporterLogo } from './components/BugReporterLogo';
import './App.css';

function RequireAuth({ children }: { children: JSX.Element }) {
  const { isLoggedIn } = useAuth();
  return isLoggedIn ? children : <Navigate to="/login" replace />;
}

function RequireAdmin({ children }: { children: JSX.Element }) {
  const { isLoggedIn, isAdmin } = useAuth();
  if (!isLoggedIn) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/report" replace />;
  return children;
}

function AppLayout() {
  const { isLoggedIn, isAdmin, user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="app">
      <nav className="nav">
        <div className="nav-brand" style={{ cursor: 'pointer' }} onClick={() => navigate('/')}>
          <BugReporterLogo width={150} />
        </div>
        <ul className="nav-links">
          {!isLoggedIn && (
            <li>
              <NavLink to="/login" className={({ isActive }) => isActive ? 'active' : ''}>
                Login
              </NavLink>
            </li>
          )}
          {isLoggedIn && (
            <li>
              <NavLink to="/report" className={({ isActive }) => isActive ? 'active' : ''}>
                Report Bug
              </NavLink>
            </li>
          )}
          {/* Standard users see their own reports */}
          {isLoggedIn && !isAdmin && (
            <li>
              <NavLink to="/my-reports" className={({ isActive }) => isActive ? 'active' : ''}>
                My Reports
              </NavLink>
            </li>
          )}
          {/* Admins see all reports */}
          {isAdmin && (
            <li>
              <NavLink to="/reports" className={({ isActive }) => isActive ? 'active' : ''}>
                All Reports
              </NavLink>
            </li>
          )}
          {isLoggedIn && (
            <li style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span className="nav-user">{user?.email}</span>
              <button className="btn-logout" onClick={logout}>Logout</button>
            </li>
          )}
        </ul>
      </nav>

      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Homepage — its own layout, no app nav */}
          <Route path="/" element={<HomePage />} />

          {/* All other pages share AppLayout (nav + main) */}
          <Route element={<AppLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/report" element={<RequireAuth><ReportPage /></RequireAuth>} />
            <Route path="/my-reports" element={<RequireAuth><MyReportsPage /></RequireAuth>} />
            <Route path="/reports" element={<RequireAdmin><AdminDashboardPage /></RequireAdmin>} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
