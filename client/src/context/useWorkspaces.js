import { useContext } from 'react'
import WorkspaceContext from './workspaceContextValue'

export default function useWorkspaces() {
  const context = useContext(WorkspaceContext)
  if (!context) throw new Error('useWorkspaces must be used inside WorkspaceProvider')
  return context
}
