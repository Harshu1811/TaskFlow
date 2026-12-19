import { Activity, BarChart3, CheckSquare, LayoutDashboard, LogOut, PanelsTopLeft, Settings, Users } from 'lucide-react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import useAuth from '../context/useAuth'
import useWorkspaces from '../context/useWorkspaces'

const navigation = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Projects', path: '/projects', icon: PanelsTopLeft },
  { label: 'Tasks', path: '/tasks', icon: CheckSquare },
  { label: 'Board', path: '/board', icon: Activity },
  { label: 'Team', path: '/team', icon: Users, adminOnly: true },
  { label: 'Analytics', path: '/analytics', icon: BarChart3 },
  { label: 'Settings', path: '/settings', icon: Settings },
]

export default function AppLayout() {
  const { user, logout } = useAuth()
  const { workspaces, currentWorkspace, loading, selectWorkspace } = useWorkspaces()
  const location = useLocation()
  const title = navigation.find(({ path }) => location.pathname.startsWith(path))?.label || 'Dashboard'
  const initials = user?.name
    ?.split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink className="brand" to="/dashboard">
          <span className="brand-mark"><CheckSquare size={19} /></span>
          <span>TaskFlow</span>
        </NavLink>

        <div className="workspace-switcher">
          <span className="workspace-avatar">TF</span>
          <div className="workspace-meta">
            <label className="workspace-select-label" htmlFor="active-workspace">Active workspace</label>
            <select
              id="active-workspace"
              className="workspace-select"
              value={currentWorkspace?._id || ''}
              onChange={(event) => selectWorkspace(event.target.value)}
              disabled={loading || workspaces.length === 0}
            >
              {workspaces.length === 0 && <option value="">No workspace yet</option>}
              {workspaces.map((workspace) => (
                <option key={workspace._id} value={workspace._id}>{workspace.name}</option>
              ))}
            </select>
            <span>{loading ? 'Loading…' : `${workspaces.length} available`}</span>
          </div>
        </div>

        <div>
          <p className="nav-label">Workspace</p>
          <nav className="side-nav" aria-label="Main navigation">
            {navigation
              .filter(({ adminOnly }) => !adminOnly || user?.role === 'admin')
              .map(({ label, path, icon: Icon }) => (
                <NavLink key={path} to={path} className={({ isActive }) => (isActive ? 'active' : '')}>
                  <Icon size={17} strokeWidth={1.8} />
                  <span>{label}</span>
                </NavLink>
              ))}
          </nav>
        </div>

        <div className="sidebar-bottom">Plan, collaborate, deliver.</div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="breadcrumb">Workspace <span aria-hidden="true">/</span> {title}</div>
          <div className="user-menu">
            <span className="user-avatar" aria-hidden="true">{initials || 'U'}</span>
            <div className="user-meta">
              <strong>{user?.name}</strong>
              <span>{user?.role}</span>
            </div>
            <button type="button" className="logout-button" onClick={logout}>
              <LogOut size={15} />
              Sign out
            </button>
          </div>
        </header>
        <main className="page-content"><Outlet /></main>
      </div>
    </div>
  )
}
