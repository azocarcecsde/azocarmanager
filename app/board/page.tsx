import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getBoards } from './actions'
import { getWorkspaces } from '@/app/workspace/actions'
import { DashboardView } from '@/components/kanban/dashboard-view'

export default async function BoardsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  const [personalBoards, workspaces] = await Promise.all([
    getBoards(null),
    getWorkspaces()
  ])

  return (
    <DashboardView 
      user={user}
      initialPersonalBoards={personalBoards}
      initialWorkspaces={workspaces}
    />
  )
}
