'use client'

import { useState, useCallback } from 'react'
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates, arrayMove } from '@dnd-kit/sortable'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { KanbanColumn } from './kanban-column'
import { TaskCard } from './task-card'
import type { BoardWithColumns, Task, ColumnWithTasks } from '@/lib/types'
import { createColumn, moveTask, reorderTasks } from '@/app/board/actions'
import type { Task } from '@/lib/types'

interface KanbanBoardProps {
  initialBoard: BoardWithColumns
}

function findColumnByTaskId(columns: ColumnWithTasks[], taskId: string): ColumnWithTasks | undefined {
  return columns.find((col) => col.tasks.some((task) => task.id === taskId))
}

export function KanbanBoard({ initialBoard }: KanbanBoardProps) {
  const [board, setBoard] = useState(initialBoard)
  const [activeTask, setActiveTask] = useState<Task | null>(null)
  const [isAddingColumn, setIsAddingColumn] = useState(false)
  const [newColumnName, setNewColumnName] = useState('')

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event
    const column = findColumnByTaskId(board.columns, active.id as string)
    const task = column?.tasks.find((t) => t.id === active.id)
    if (task) setActiveTask(task)
  }

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event
    if (!over) return

    const activeId = active.id as string
    const overId = over.id as string

    setBoard((prev) => {
      const activeColumn = findColumnByTaskId(prev.columns, activeId)
      let overColumn = findColumnByTaskId(prev.columns, overId)

      // Si se arrastra sobre una columna vacía directamente
      if (!overColumn) {
        overColumn = prev.columns.find((col) => col.id === overId)
      }

      if (!activeColumn || !overColumn || activeColumn.id === overColumn.id) {
        return prev
      }

      const activeColIndex = prev.columns.findIndex((col) => col.id === activeColumn.id)
      const overColIndex = prev.columns.findIndex((col) => col.id === overColumn!.id)

      const activeTasksCopy = [...prev.columns[activeColIndex].tasks]
      const overTasksCopy = [...prev.columns[overColIndex].tasks]

      const activeTaskIndex = activeTasksCopy.findIndex((task) => task.id === activeId)
      if (activeTaskIndex === -1) return prev

      const originalTask = activeTasksCopy[activeTaskIndex]
      const movedTask: Task = {
        ...originalTask,
        column_id: overColumn!.id,
        subtasks: originalTask.subtasks ?? [],
      }
      activeTasksCopy.splice(activeTaskIndex, 1)

      const overTaskIndex = overTasksCopy.findIndex((task) => task.id === overId)
      const insertIndex = overTaskIndex >= 0 ? overTaskIndex : overTasksCopy.length
      overTasksCopy.splice(insertIndex, 0, movedTask)

      const newColumns = prev.columns.map((col, idx) => {
        if (idx === activeColIndex) return { ...col, tasks: activeTasksCopy }
        if (idx === overColIndex) return { ...col, tasks: overTasksCopy }
        return col
      })

      return { ...prev, columns: newColumns }
    })
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    setActiveTask(null)

    if (!over) return

    const activeId = active.id as string
    const overId = over.id as string

    // Usar el estado más reciente del board para encontrar columnas
    setBoard((prev) => {
      const activeColumn = findColumnByTaskId(prev.columns, activeId)
      let overColumn = findColumnByTaskId(prev.columns, overId)

      if (!overColumn) {
        overColumn = prev.columns.find((col) => col.id === overId)
      }

      if (!activeColumn || !overColumn) return prev

      if (activeColumn.id === overColumn.id) {
        // Reordenar dentro de la misma columna
        const columnIndex = prev.columns.findIndex((col) => col.id === activeColumn.id)
        const tasks = prev.columns[columnIndex].tasks
        const oldIndex = tasks.findIndex((t) => t.id === activeId)
        const newIndex = tasks.findIndex((t) => t.id === overId)

        if (oldIndex === newIndex || newIndex === -1) return prev

        const newTasks = arrayMove(tasks, oldIndex, newIndex)
        const newColumns = prev.columns.map((col, idx) =>
          idx === columnIndex ? { ...col, tasks: newTasks } : col
        )

        // Persistir en DB de forma asíncrona
        const updates = newTasks.map((task, index) => ({ id: task.id, position: index }))
        reorderTasks(updates)

        return { ...prev, columns: newColumns }
      } else {
        // Mover a diferente columna — ya actualizado en dragOver, solo persistir en DB
        const overColInPrev = prev.columns.find((col) => col.id === overColumn!.id)
        const task = overColInPrev?.tasks.find((t) => t.id === activeId)
        if (task) {
          const newPosition = overColInPrev!.tasks.indexOf(task)
          moveTask(activeId, overColumn!.id, newPosition)
        }
        return prev
      }
    })
  }

  const handleAddColumn = async () => {
    if (!newColumnName.trim()) return
    const newColumn = await createColumn(board.id, newColumnName.trim())
    if (newColumn) {
      setBoard((prev) => ({
        ...prev,
        columns: [...prev.columns, { ...newColumn, tasks: [] }],
      }))
    }
    setNewColumnName('')
    setIsAddingColumn(false)
  }

  const handleTaskCreated = useCallback((columnId: string, task: Task) => {
    setBoard((prev) => ({
      ...prev,
      columns: prev.columns.map((col) =>
        col.id === columnId
          ? { ...col, tasks: [...col.tasks, task] }
          : col
      ),
    }))
  }, [])

  const handleRefresh = useCallback(() => {
    window.location.reload()
  }, [])

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 overflow-x-auto pb-4 min-h-[calc(100vh-12rem)]">
        {board.columns.map((column) => (
          <KanbanColumn
            key={column.id}
            column={column}
            onUpdate={handleRefresh}
            onTaskCreated={handleTaskCreated}
            onTaskUpdated={handleRefresh}
          />
        ))}

        {isAddingColumn ? (
          <div className="w-72 shrink-0 bg-muted/50 rounded-lg p-3 space-y-2">
            <Input
              value={newColumnName}
              onChange={(e) => setNewColumnName(e.target.value)}
              placeholder="Nombre de la columna"
              className="text-sm"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddColumn()
                if (e.key === 'Escape') {
                  setNewColumnName('')
                  setIsAddingColumn(false)
                }
              }}
            />
            <div className="flex gap-2">
              <Button size="sm" className="flex-1" onClick={handleAddColumn}>
                Agregar
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setNewColumnName('')
                  setIsAddingColumn(false)
                }}
              >
                Cancelar
              </Button>
            </div>
          </div>
        ) : (
          <Button
            variant="outline"
            className="w-72 shrink-0 h-12 border-dashed"
            onClick={() => setIsAddingColumn(true)}
          >
            <Plus className="h-4 w-4 mr-2" />
            Agregar columna
          </Button>
        )}
      </div>

      <DragOverlay>
        {activeTask ? (
          <div className="w-64 opacity-90">
            <TaskCard task={activeTask} onUpdate={() => {}} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}
