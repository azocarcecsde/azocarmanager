export type Priority = 'alta' | 'media' | 'baja'

export interface Subtask {
  id: string
  task_id: string
  user_id: string
  title: string
  completed: boolean
  position: number
  created_at: string
  updated_at: string
}

export interface Workspace {
  id: string
  owner_id: string
  name: string
  access_code: string
  created_at: string
  updated_at: string
}

export interface WorkspaceMember {
  id: string
  workspace_id: string
  user_id: string
  user_email?: string
  joined_at: string
}

export interface WorkspaceWithMembers extends Workspace {
  members: WorkspaceMember[]
}

export interface Board {
  id: string
  user_id: string
  workspace_id: string | null
  name: string
  created_at: string
  updated_at: string
}

export interface Column {
  id: string
  board_id: string
  name: string
  position: number
  created_at: string
}

export interface Task {
  id: string
  column_id: string
  user_id: string
  title: string
  description: string | null
  position: number
  due_date: string | null
  priority: Priority
  labels: string[]
  subtasks?: Subtask[]
  created_at: string
  updated_at: string
}

export interface ColumnWithTasks extends Column {
  tasks: Task[]
}

export interface BoardWithColumns extends Board {
  columns: ColumnWithTasks[]
}
