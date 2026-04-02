import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getWorkspaceBoards, isWorkspaceOwner, getWorkspaceMembersWithEmails } from '../actions'
import { WorkspaceView } from '@/components/kanban/workspace-view'

export default async function WorkspacePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  // Get workspace info
  const { data: workspace } = await supabase
    .from('workspaces')
    .select('*')
    .eq('id', id)
    .single()

  if (!workspace) {
    redirect('/board')
  }

  const [boards, isOwner, members] = await Promise.all([
    getWorkspaceBoards(id),
    isWorkspaceOwner(id),
    getWorkspaceMembersWithEmails(id)
  ])

  return (
    <WorkspaceView
      workspace={workspace}
      boards={boards}
      members={members}
      isOwner={isOwner}
      currentUserId={user.id}
    />
  )
}
