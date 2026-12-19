import { useCallback, useEffect, useMemo, useState } from 'react'
import useAuth from './useAuth'
import { createWorkspace as createWorkspaceRequest, fetchWorkspaces } from '../services/workspaces'

import WorkspaceContext from './workspaceContextValue'

export function WorkspaceProvider({ children }) {
  const { user } = useAuth()
  const [workspaces, setWorkspaces] = useState([])
  const [currentWorkspaceId, setCurrentWorkspaceId] = useState(
    () => localStorage.getItem('taskflow_workspace_id'),
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadWorkspaces = useCallback(async () => {
    try {
      const results = await fetchWorkspaces()
      setWorkspaces(results)
      const savedId = localStorage.getItem('taskflow_workspace_id')
      const selected = results.find((workspace) => workspace._id === savedId) || results[0]
      setCurrentWorkspaceId(selected?._id || '')
      if (selected?._id) localStorage.setItem('taskflow_workspace_id', selected._id)
      else localStorage.removeItem('taskflow_workspace_id')
      setError('')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load workspaces.')
      setWorkspaces([])
      setCurrentWorkspaceId('')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!user) return undefined

    let active = true
    fetchWorkspaces()
      .then((results) => {
        if (!active) return
        setWorkspaces(results)
        const savedId = localStorage.getItem('taskflow_workspace_id')
        const selected = results.find((workspace) => workspace._id === savedId) || results[0]
        setCurrentWorkspaceId(selected?._id || '')
        if (selected?._id) localStorage.setItem('taskflow_workspace_id', selected._id)
        else localStorage.removeItem('taskflow_workspace_id')
        setError('')
      })
      .catch((requestError) => {
        if (!active) return
        setError(requestError.response?.data?.message || 'Could not load workspaces.')
        setWorkspaces([])
        setCurrentWorkspaceId('')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [user])

  const selectWorkspace = useCallback((workspaceId) => {
    setCurrentWorkspaceId(workspaceId)
    if (workspaceId) localStorage.setItem('taskflow_workspace_id', workspaceId)
    else localStorage.removeItem('taskflow_workspace_id')
  }, [])

  const addWorkspace = useCallback(async (payload) => {
    const workspace = await createWorkspaceRequest(payload)
    setWorkspaces((current) => [workspace, ...current])
    selectWorkspace(workspace._id)
    return workspace
  }, [selectWorkspace])

  const currentWorkspace = workspaces.find(({ _id }) => _id === currentWorkspaceId) || null
  const value = useMemo(() => ({
    workspaces,
    currentWorkspace,
    loading,
    error,
    selectWorkspace,
    addWorkspace,
    refreshWorkspaces: loadWorkspaces,
  }), [workspaces, currentWorkspace, loading, error, selectWorkspace, addWorkspace, loadWorkspaces])

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
}
