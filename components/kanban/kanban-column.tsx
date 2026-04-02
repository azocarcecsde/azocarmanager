'use client'

import { useState } from 'react'
import { useDroppable } from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { Plus, MoreHorizontal, Pencil, Trash2, X, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { TaskCard } from './task-card'
import type { ColumnWithTasks, Task } from '@/lib/types'
import { createTask, updateColumn, deleteColumn } from '@/app/board/actions'

interface KanbanColumnProps {
  column: ColumnWithTasks
  onUpdate: () => void
  onTaskCreated: (columnId: string, task: Task) => void
  onTaskUpdated: () => void
}

export function KanbanColumn({ column, onUpdate, onTaskCreated, onTaskUpdated }: KanbanColumnProps) {
  const [isAddingTask, setIsAddingTask] = useState(false)
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [isEditingName, setIsEditingName] = useState(false)
  const [columnName, setColumnName] = useState(column.name)

  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
  })

  const handleAddTask = async () => {
    if (!newTaskTitle.trim()) return
    const newTask = await createTask(column.id, newTaskTitle.trim())
    setNewTaskTitle('')
    setIsAddingTask(false)
    if (newTask) {
      onTaskCreated(column.id, { ...newTask, subtasks: [] })
    }
  }

  const handleUpdateColumnName = async () => {
    if (!columnName.trim()) return
    await updateColumn(column.id, columnName.trim())
    setIsEditingName(false)
    onUpdate()
  }

  const handleDeleteColumn = async () => {
    await deleteColumn(column.id)
    onUpdate()
  }

  return (
    <div
      className={`flex flex-col w-72 shrink-0 bg-muted/50 rounded-lg p-3 ${
        isOver ? 'ring-2 ring-primary/50' : ''
      }`}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between mb-3">
        {isEditingName ? (
          <div className="flex items-center gap-1 flex-1">
            <Input
              value={columnName}
              onChange={(e) => setColumnName(e.target.value)}
              className="h-7 text-sm font-semibold"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleUpdateColumnName()
                if (e.key === 'Escape') {
                  setColumnName(column.name)
                  setIsEditingName(false)
                }
              }}
            />
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => {
              setColumnName(column.name)
              setIsEditingName(false)
            }}>
              <X className="h-3 w-3" />
            </Button>
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={handleUpdateColumnName}>
              <Check className="h-3 w-3" />
            </Button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-sm text-foreground">{column.name}</h3>
              <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                {column.tasks.length}
              </span>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="icon" variant="ghost" className="h-7 w-7">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setIsEditingName(true)}>
                  <Pencil className="h-4 w-4 mr-2" />
                  Renombrar
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={handleDeleteColumn}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Eliminar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        )}
      </div>

      {/* Tasks List */}
      <div
        ref={setNodeRef}
        className="flex-1 space-y-2 min-h-[100px] overflow-y-auto"
      >
        <SortableContext
          items={column.tasks.map((t) => t.id)}
          strategy={verticalListSortingStrategy}
        >
          {column.tasks.map((task) => (
            <TaskCard key={task.id} task={task} onUpdate={onTaskUpdated} />
          ))}
        </SortableContext>
      </div>

      {/* Add Task */}
      {isAddingTask ? (
        <div className="mt-3 space-y-2">
          <Input
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            placeholder="Título de la tarea"
            className="text-sm"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAddTask()
              if (e.key === 'Escape') {
                setNewTaskTitle('')
                setIsAddingTask(false)
              }
            }}
          />
          <div className="flex gap-2">
            <Button size="sm" className="flex-1" onClick={handleAddTask}>
              Agregar
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setNewTaskTitle('')
                setIsAddingTask(false)
              }}
            >
              Cancelar
            </Button>
          </div>
        </div>
      ) : (
        <Button
          variant="ghost"
          className="mt-3 w-full justify-start text-muted-foreground hover:text-foreground"
          onClick={() => setIsAddingTask(true)}
        >
          <Plus className="h-4 w-4 mr-2" />
          Agregar tarea
        </Button>
      )}
    </div>
  )
}
