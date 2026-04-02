'use client'

import { useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { GripVertical, Trash2, CalendarIcon, ListChecks } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import type { Task, Priority } from '@/lib/types'
import { deleteTask } from '@/app/board/actions'
import { TaskDetailModal } from './task-detail-modal'

const PRIORITY_CONFIG: Record<Priority, { label: string; dot: string }> = {
  alta: { label: 'Alta', dot: 'bg-red-500' },
  media: { label: 'Media', dot: 'bg-yellow-500' },
  baja: { label: 'Baja', dot: 'bg-green-500' },
}

interface TaskCardProps {
  task: Task
  onUpdate: () => void
}

export function TaskCard({ task: initialTask, onUpdate }: TaskCardProps) {
  const [task, setTask] = useState(initialTask)
  const [isDeleting, setIsDeleting] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation()
    setIsDeleting(true)
    await deleteTask(task.id)
    onUpdate()
  }

  const subtasks = task.subtasks ?? []
  const completedCount = subtasks.filter((s) => s.completed).length
  const progress = subtasks.length > 0 ? Math.round((completedCount / subtasks.length) * 100) : 0
  const priority = task.priority ?? 'media'

  const isDueSoon = task.due_date
    ? new Date(task.due_date + 'T00:00:00') < new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)
    : false
  const isOverdue = task.due_date
    ? new Date(task.due_date + 'T00:00:00') < new Date(new Date().setHours(0, 0, 0, 0))
    : false

  return (
    <>
      <Card
        ref={setNodeRef}
        style={style}
        className={`bg-card border-border group cursor-pointer ${
          isDragging ? 'opacity-50 shadow-lg' : 'hover:shadow-md transition-shadow'
        }`}
        onClick={() => setModalOpen(true)}
      >
        <CardContent className="p-3 space-y-2">
          {/* Top row: drag handle + title + delete */}
          <div className="flex items-start gap-2">
            <button
              {...attributes}
              {...listeners}
              className="mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-foreground shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <GripVertical className="h-4 w-4" />
            </button>
            <p className="flex-1 text-sm font-medium text-foreground break-words leading-snug">
              {task.title}
            </p>
            <Button
              size="icon"
              variant="ghost"
              className="h-6 w-6 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>

          {/* Labels */}
          {task.labels && task.labels.length > 0 && (
            <div className="flex flex-wrap gap-1 pl-6">
              {task.labels.slice(0, 3).map((label) => (
                <span
                  key={label}
                  className="px-2 py-0.5 bg-primary/10 text-primary rounded-full text-[10px] font-medium"
                >
                  {label}
                </span>
              ))}
              {task.labels.length > 3 && (
                <span className="px-2 py-0.5 bg-muted text-muted-foreground rounded-full text-[10px]">
                  +{task.labels.length - 3}
                </span>
              )}
            </div>
          )}

          {/* Subtask progress */}
          {subtasks.length > 0 && (
            <div className="pl-6 space-y-1">
              <div className="flex items-center gap-1.5">
                <ListChecks className="h-3 w-3 text-muted-foreground shrink-0" />
                <Progress value={progress} className="h-1.5 flex-1" />
                <span className="text-[10px] text-muted-foreground shrink-0">
                  {completedCount}/{subtasks.length}
                </span>
              </div>
            </div>
          )}

          {/* Footer: priority + due date */}
          <div className="flex items-center justify-between pl-6">
            <div className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full shrink-0 ${PRIORITY_CONFIG[priority].dot}`} />
              <span className="text-[10px] text-muted-foreground">{PRIORITY_CONFIG[priority].label}</span>
            </div>
            {task.due_date && (
              <div
                className={`flex items-center gap-1 text-[10px] font-medium ${
                  isOverdue
                    ? 'text-red-600'
                    : isDueSoon
                    ? 'text-yellow-600'
                    : 'text-muted-foreground'
                }`}
              >
                <CalendarIcon className="h-3 w-3" />
                {format(new Date(task.due_date + 'T00:00:00'), "d MMM", { locale: es })}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <TaskDetailModal
        task={task}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onUpdate={(updated) => {
          setTask(updated)
          setModalOpen(false)
        }}
      />
    </>
  )
}
