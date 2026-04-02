import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getBoardWithColumns } from '../actions'
import { KanbanBoard } from '@/components/kanban/kanban-board'
import { BoardHeader } from '@/components/kanban/board-header'

interface BoardPageProps {
  params: Promise<{ id: string }>
}

export default async function BoardPage({ params }: BoardPageProps) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  const board = await getBoardWithColumns(id)

  if (!board) {
    redirect('/board')
  }

  return (
    <div className="min-h-screen bg-background">
      <BoardHeader boardName={board.name} userEmail={user.email} />
      <main className="p-6">
        <KanbanBoard initialBoard={board} />
      </main>
    </div>
  )
}
