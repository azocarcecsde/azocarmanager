'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidateTag } from 'next/cache'
import type { Board, Column, Task, Subtask, Priority } from '@/lib/types'

// Board actions
export async function createBoard(name: string, workspaceId?: string): Promise<Board | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return null
  
  const { data, error } = await supabase
    .from('boards')
    .insert({ 
      name, 
      user_id: user.id,
      workspace_id: workspaceId || null
    })
    .select()
    .single()
  
  if (error) {
    console.error('Error creating board:', error)
    return null
  }
  
  // Create default columns
  const defaultColumns = ['Por hacer', 'En progreso', 'Completado']
  for (let i = 0; i < defaultColumns.length; i++) {
    await supabase
      .from('columns')
      .insert({ board_id: data.id, name: defaultColumns[i], position: i })
  }
  
  revalidateTag('boards', 'max')
  return data
}

export async function getBoards(workspaceId?: string | null): Promise<Board[]> {
  const supabase = await createClient()
  
  let query = supabase.from('boards').select('*')
  
  if (workspaceId) {
    query = query.eq('workspace_id', workspaceId)
  } else {
    query = query.is('workspace_id', null)
  }
  
  const { data, error } = await query.order('created_at', { ascending: false })
  
  if (error) {
    console.error('Error fetching boards:', error)
    return []
  }
  
  return data || []
}

export async function deleteBoard(boardId: string): Promise<boolean> {
  const supabase = await createClient()
  
  const { error } = await supabase
    .from('boards')
    .delete()
    .eq('id', boardId)
  
  if (error) {
    console.error('Error deleting board:', error)
    return false
  }
  
  revalidateTag('boards', 'max')
  return true
}

// Column actions
export async function getBoardWithColumns(boardId: string) {
  const supabase = await createClient()
  
  const { data: board, error: boardError } = await supabase
    .from('boards')
    .select('*')
    .eq('id', boardId)
    .single()
  
  if (boardError || !board) {
    console.error('Error fetching board:', boardError)
    return null
  }
  
  const { data: columns, error: columnsError } = await supabase
    .from('columns')
    .select('*')
    .eq('board_id', boardId)
    .order('position', { ascending: true })
  
  if (columnsError) {
    console.error('Error fetching columns:', columnsError)
    return null
  }
  
  const { data: tasks, error: tasksError } = await supabase
    .from('tasks')
    .select('*, subtasks(*)')
    .in('column_id', columns?.map(c => c.id) || [])
    .order('position', { ascending: true })
  
  if (tasksError) {
    console.error('Error fetching tasks:', tasksError)
    return null
  }
  
  const columnsWithTasks = columns?.map(column => ({
    ...column,
    tasks: tasks?.filter(task => task.column_id === column.id) || []
  })) || []
  
  return {
    ...board,
    columns: columnsWithTasks
  }
}

export async function createColumn(boardId: string, name: string): Promise<Column | null> {
  const supabase = await createClient()
  
  // Get max position
  const { data: columns } = await supabase
    .from('columns')
    .select('position')
    .eq('board_id', boardId)
    .order('position', { ascending: false })
    .limit(1)
  
  const maxPosition = columns?.[0]?.position ?? -1
  
  const { data, error } = await supabase
    .from('columns')
    .insert({ board_id: boardId, name, position: maxPosition + 1 })
    .select()
    .single()
  
  if (error) {
    console.error('Error creating column:', error)
    return null
  }
  
  revalidateTag('board', 'max')
  return data
}

export async function updateColumn(columnId: string, name: string): Promise<boolean> {
  const supabase = await createClient()
  
  const { error } = await supabase
    .from('columns')
    .update({ name })
    .eq('id', columnId)
  
  if (error) {
    console.error('Error updating column:', error)
    return false
  }
  
  revalidateTag('board', 'max')
  return true
}

export async function deleteColumn(columnId: string): Promise<boolean> {
  const supabase = await createClient()
  
  const { error } = await supabase
    .from('columns')
    .delete()
    .eq('id', columnId)
  
  if (error) {
    console.error('Error deleting column:', error)
    return false
  }
  
  revalidateTag('board', 'max')
  return true
}

// Task actions
export async function createTask(columnId: string, title: string, description?: string): Promise<Task | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return null
  
  const { data: tasks } = await supabase
    .from('tasks')
    .select('position')
    .eq('column_id', columnId)
    .order('position', { ascending: false })
    .limit(1)
  
  const maxPosition = tasks?.[0]?.position ?? -1
  
  const { data, error } = await supabase
    .from('tasks')
    .insert({
      column_id: columnId,
      user_id: user.id,
      title,
      description: description || null,
      position: maxPosition + 1,
      priority: 'media',
      labels: [],
    })
    .select()
    .single()
  
  if (error) {
    console.error('Error creating task:', error)
    return null
  }
  
  revalidateTag('board', 'max')
  return data
}

export async function updateTask(
  taskId: string,
  updates: {
    title?: string
    description?: string
    due_date?: string | null
    priority?: Priority
    labels?: string[]
  }
): Promise<boolean> {
  const supabase = await createClient()
  
  const { error } = await supabase
    .from('tasks')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', taskId)
  
  if (error) {
    console.error('Error updating task:', error)
    return false
  }
  
  revalidateTag('board', 'max')
  return true
}

export async function deleteTask(taskId: string): Promise<boolean> {
  const supabase = await createClient()
  
  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', taskId)
  
  if (error) {
    console.error('Error deleting task:', error)
    return false
  }
  
  revalidateTag('board', 'max')
  return true
}

export async function moveTask(taskId: string, newColumnId: string, newPosition: number): Promise<boolean> {
  const supabase = await createClient()
  
  const { error } = await supabase
    .from('tasks')
    .update({
      column_id: newColumnId,
      position: newPosition,
      updated_at: new Date().toISOString()
    })
    .eq('id', taskId)
  
  if (error) {
    console.error('Error moving task:', error)
    return false
  }
  
  revalidateTag('board', 'max')
  return true
}

export async function reorderTasks(updates: { id: string; position: number }[]): Promise<boolean> {
  const supabase = await createClient()
  
  for (const update of updates) {
    const { error } = await supabase
      .from('tasks')
      .update({ position: update.position })
      .eq('id', update.id)
    
    if (error) {
      console.error('Error reordering task:', error)
      return false
    }
  }
  
  revalidateTag('board', 'max')
  return true
}

// Subtask actions
export async function createSubtask(taskId: string, title: string): Promise<Subtask | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: existing } = await supabase
    .from('subtasks')
    .select('position')
    .eq('task_id', taskId)
    .order('position', { ascending: false })
    .limit(1)

  const maxPosition = existing?.[0]?.position ?? -1

  const { data, error } = await supabase
    .from('subtasks')
    .insert({ task_id: taskId, user_id: user.id, title, position: maxPosition + 1 })
    .select()
    .single()

  if (error) {
    console.error('Error creating subtask:', error)
    return null
  }
  return data
}

export async function updateSubtask(subtaskId: string, updates: { title?: string; completed?: boolean }): Promise<boolean> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('subtasks')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', subtaskId)

  if (error) {
    console.error('Error updating subtask:', error)
    return false
  }
  return true
}

export async function deleteSubtask(subtaskId: string): Promise<boolean> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('subtasks')
    .delete()
    .eq('id', subtaskId)

  if (error) {
    console.error('Error deleting subtask:', error)
    return false
  }
  return true
}

export async function getSubtasks(taskId: string): Promise<Subtask[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('subtasks')
    .select('*')
    .eq('task_id', taskId)
    .order('position', { ascending: true })

  if (error) {
    console.error('Error fetching subtasks:', error)
    return []
  }
  return data || []
}

// Auth actions
export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
}
