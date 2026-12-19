import { useState } from 'react'
import { CheckSquare, LogOut, ShieldCheck, UserRound } from 'lucide-react'
import useAuth from '../context/useAuth'

export default function SettingsPage() {
  const { user, logout } = useAuth()
  const [notice, setNotice] = useState('')
  const initials = user?.name?.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()

  return (
    <div className="settings-page">
      <div className="page-heading"><div><div className="eyebrow">PREFERENCES</div><h1>Settings</h1><p>Your account details and sign-in controls.</p></div></div>
      <section className="content-card profile-card">
        <div className="settings-section-heading"><span className="settings-icon"><UserRound size={18} /></span><div><h2>Profile information</h2><p>Your TaskFlow account profile.</p></div></div>
        <div className="profile-summary"><span className="profile-avatar">{initials || 'U'}</span><div><strong>{user?.name}</strong><span>{user?.email}</span></div></div>
        <div className="profile-detail-grid">
          <div><span>Full name</span><strong>{user?.name}</strong></div>
          <div><span>Email address</span><strong>{user?.email}</strong></div>
          <div><span>Account role</span><strong className="role-badge"><ShieldCheck size={13} />{user?.role}</strong></div>
        </div>
      </section>

      <section className="content-card security-card">
        <div className="settings-section-heading"><span className="settings-icon"><ShieldCheck size={18} /></span><div><h2>Account security</h2><p>Manage your sign-in session.</p></div></div>
        <div className="security-row"><div><strong>Password changes</strong><span>Password updates are not currently supported by the backend.</span></div><span className="coming-soon">Not available</span></div>
        <div className="security-row"><div><strong>Sign out</strong><span>End your current session on this device.</span></div><button className="secondary-button" type="button" onClick={() => { logout(); setNotice('You have been signed out.') }}><LogOut size={15} /> Sign out</button></div>
      </section>
      {notice && <p className="settings-notice" role="status"><CheckSquare size={15} />{notice}</p>}
    </div>
  )
}
