import { useEffect, useState } from 'react'
import { MailPlus, ShieldCheck, UserMinus, Users } from 'lucide-react'
import api from '../services/api'
import useAuth from '../context/useAuth'
import useWorkspaces from '../context/useWorkspaces'

export default function TeamPage() {
  const { user } = useAuth()
  const { currentWorkspace } = useWorkspaces()
  const canManageMembers = user?.role === 'admin'
    && String(currentWorkspace?.owner?._id || currentWorkspace?.owner) === String(user?.id)
  const [members, setMembers] = useState([])
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    if (!currentWorkspace) return undefined

    let active = true
    api.get(`/workspaces/${currentWorkspace._id}`)
      .then(({ data }) => {
        if (active) setMembers(data.workspace.members || [])
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Could not load workspace members.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [currentWorkspace, refreshKey])

  const addMember = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    setSaving(true)
    try {
      const { data } = await api.post(`/workspaces/${currentWorkspace._id}/members`, { email: email.trim() })
      setMembers((current) => [...current, data.member])
      setEmail('')
      setSuccess(`${data.member.name} was added to the workspace.`)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not add that member.')
    } finally {
      setSaving(false)
    }
  }

  const removeMember = async (member) => {
    if (!window.confirm(`Remove ${member.name} from this workspace?`)) return
    setError('')
    setSuccess('')
    try {
      await api.delete(`/workspaces/${currentWorkspace._id}/members/${member._id}`)
      setMembers((current) => current.filter(({ _id }) => _id !== member._id))
      setSuccess(`${member.name} was removed from the workspace.`)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not remove that member.')
    }
  }

  if (!currentWorkspace) return <section className="empty-panel"><h2>No active workspace</h2><p>Select a workspace to see its team.</p></section>

  return (
    <div className="team-page">
      <div className="page-heading">
        <div><div className="eyebrow">PEOPLE · {currentWorkspace.name.toUpperCase()}</div><h1>Team</h1><p>Manage who can collaborate in this workspace.</p></div>
        <span className="team-count"><Users size={16} /> {members.length} members</span>
      </div>

      {canManageMembers && (
        <section className="content-card invite-card">
          <div className="invite-copy"><div className="invite-icon"><MailPlus size={18} /></div><div><h2>Invite a teammate</h2><p>Add an existing TaskFlow account by email address.</p></div></div>
          <form className="invite-form" onSubmit={addMember}>
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="teammate@company.com" aria-label="Member email address" required />
            <button type="submit" className="primary-button" disabled={saving}>{saving ? 'Adding…' : 'Add member'}</button>
          </form>
        </section>
      )}

      {error && <div className="inline-error" role="alert">{error}<button type="button" className="text-button" onClick={() => { setLoading(true); setRefreshKey((key) => key + 1) }}>Retry</button></div>}
      {success && <div className="success-message" role="status">{success}</div>}

      <section className="content-card team-list-card">
        <div className="section-heading"><div><h2>Workspace members</h2><p>People with access to {currentWorkspace.name}</p></div></div>
        {loading ? <div className="chart-placeholder">Loading team…</div> : members.length === 0 ? <div className="chart-placeholder">No members found for this workspace.</div> : (
          <div className="team-list">
            {members.map((member) => {
              const isOwner = String(currentWorkspace.owner?._id || currentWorkspace.owner) === member._id
              return (
                <article className="team-member-row" key={member._id}>
                  <span className="member-avatar">{member.name?.[0]?.toUpperCase() || 'U'}</span>
                  <div className="member-details"><strong>{member.name}</strong><span>{member.email}</span></div>
                  <span className={`role-badge ${isOwner || member.role === 'admin' ? 'admin' : ''}`}>
                    {isOwner ? <><ShieldCheck size={13} /> Owner</> : member.role || 'Member'}
                  </span>
                  {canManageMembers && !isOwner && (
                    <button className="icon-button danger-icon" type="button" aria-label={`Remove ${member.name}`} onClick={() => removeMember(member)}><UserMinus size={16} /></button>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>
      {!canManageMembers && <p className="team-note">Only the workspace-owning administrator can invite or remove members.</p>}
    </div>
  )
}
