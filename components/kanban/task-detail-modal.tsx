'use client'

import { useState, useEffect } from 'react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Progress } from '@/components/ui/progress'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'
import {
  CalendarIcon,
  Plus,
  Trash2,
  Pencil,
  Check,
  X,
  Tag,
} from 'lucide-react'
import type { Task, Subtask, Priority } from '@/lib/types'
import {
  updateTask,
  createSubtask,
  updateSubtask,
  deleteSubtask,
} from '@/app/board/actions'

const PRIORITY_CONFIG: Record<Priority, { label: string; className: string }> = {
  alta: { label: 'Alta', className: 'bg-red-100 text-red-700 border-red-200' },
  media: { label: 'Media', className: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
  baja: { label: 'Baja', className: 'bg-green-100 text-green-700 border-green-200' },
}

const PRESET_LABELS = ['Diseño', 'Dev', 'Bug', 'Feature', 'Urgente', 'Revisión']

interface TaskDetailModalProps {
  task: Task
  open: boolean
  onClose: () => void
  onUpdate: (updatedTask: Task) => void
}

export function TaskDetailModal({ task, open, onClose, onUpdate }: TaskDetailModalProps) {
  const [title, setTitle] = useState(task.title)
  const [description, setDescription] = useState(task.description || '')
  const [priority, setPriority] = useState<Priority>(task.priority ?? 'media')
  const [labels, setLabels] = useState<string[]>(task.labels ?? [])
  const [dueDate, setDueDate] = useState<Date | undefined>(
    task.due_date ? new Date(task.due_date + 'T00:00:00') : undefined
  )
  const [subtasks, setSubtasks] = useState<Subtask[]>(task.subtasks ?? [])
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('')
  const [editingSubtaskId, setEditingSubtaskId] = useState<string | null>(null)
  const [editingSubtaskTitle, setEditingSubtaskTitle] = useState('')
  const [newLabelInput, setNewLabelInput] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [calendarOpen, setCalendarOpen] = useState(false)

  const completedCount = subtasks.filter((s) => s.completed).length
  const progress = subtasks.length > 0 ? Math.round((completedCount / subtasks.length) * 100) : 0

  useEffect(() => {
    setTitle(task.title)
    setDescription(task.description || '')
    setPriority(task.priority ?? 'media')
    setLabels(task.labels ?? [])
    setDueDate(task.due_date ? new Date(task.due_date + 'T00:00:00') : undefined)
    setSubtasks(task.subtasks ?? [])
  }, [task])

  const handleSave = async () => {
    setIsSaving(true)
    await updateTask(task.id, {
      title,
      description,
      priority,
      labels,
      due_date: dueDate ? format(dueDate, 'yyyy-MM-dd') : null,
    })
    onUpdate({
      ...task,
      title,
      description,
      priority,
      labels,
      due_date: dueDate ? format(dueDate, 'yyyy-MM-dd') : null,
      subtasks,
    })
    setIsSaving(false)
  }

  const handleToggleLabel = (label: string) => {
    setLabels((prev) =>
      prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]
    )
  }

  const handleAddCustomLabel = () => {
    const trimmed = newLabelInput.trim()
    if (!trimmed || labels.includes(trimmed)) return
    setLabels((prev) => [...prev, trimmed])
    setNewLabelInput('')
  }

  const handleAddSubtask = async () => {
    if (!newSubtaskTitle.trim()) return
    const created = await createSubtask(task.id, newSubtaskTitle.trim())
    if (created) setSubtasks((prev) => [...prev, created])
    setNewSubtaskTitle('')
  }

  const handleToggleSubtask = async (subtask: Subtask) => {
    const updated = !subtask.completed
    await updateSubtask(subtask.id, { completed: updated })
    setSubtasks((prev) =>
      prev.map((s) => (s.id === subtask.id ? { ...s, completed: updated } : s))
    )
  }

  const handleEditSubtask = async (subtaskId: string) => {
    if (!editingSubtaskTitle.trim()) return
    await updateSubtask(subtaskId, { title: editingSubtaskTitle.trim() })
    setSubtasks((prev) =>
      prev.map((s) => (s.id === subtaskId ? { ...s, title: editingSubtaskTitle.trim() } : s))
    )
    setEditingSubtaskId(null)
    setEditingSubtaskTitle('')
  }

  const handleDeleteSubtask = async (subtaskId: string) => {
    await deleteSubtask(subtaskId)
    setSubtasks((prev) => prev.filter((s) => s.id !== subtaskId))
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="sr-only">Detalle de tarea</DialogTitle>
          <DialogDescription className="sr-only">
            Edita el título, descripción, prioridad, etiquetas, fecha límite y subtareas de la tarea.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 pt-2">
          {/* Title */}
          <div>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="text-lg font-semibold border-none shadow-none px-0 focus-visible:ring-0 h-auto"
              placeholder="Título de la tarea"
            />
          </div>

          <Separator />

          {/* Priority + Due Date row */}
          <div className="flex flex-wrap gap-4">
            {/* Priority */}
            <div className="flex flex-col gap-1.5 min-w-[130px]">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Prioridad
              </label>
              <Select value={priority} onValueChange={(v) => setPriority(v as Priority)}>
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="alta">
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />
                      Alta
                    </span>
                  </SelectItem>
                  <SelectItem value="media">
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-yellow-500 inline-block" />
                      Media
                    </span>
                  </SelectItem>
                  <SelectItem value="baja">
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-green-500 inline-block" />
                      Baja
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Due Date */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Fecha límite
              </label>
              <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="h-8 text-sm gap-2 font-normal">
                    <CalendarIcon className="h-3.5 w-3.5" />
                    {dueDate
                      ? format(dueDate, "d 'de' MMM, yyyy", { locale: es })
                      : 'Sin fecha'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={dueDate}
                    onSelect={(date) => {
                      setDueDate(date)
                      setCalendarOpen(false)
                    }}
                    initialFocus
                  />
                  {dueDate && (
                    <div className="p-2 border-t">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-full text-muted-foreground"
                        onClick={() => { setDueDate(undefined); setCalendarOpen(false) }}
                      >
                        Quitar fecha
                      </Button>
                    </div>
                  )}
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* Labels */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
              <Tag className="h-3 w-3" />
              Etiquetas
            </label>
            <div className="flex flex-wrap gap-2">
              {PRESET_LABELS.map((label) => (
                <button
                  key={label}
                  onClick={() => handleToggleLabel(label)}
                  className={`px-2.5 py-0.5 rounded-full text-xs font-medium border transition-colors ${
                    labels.includes(label)
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-muted text-muted-foreground border-border hover:border-primary/50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                value={newLabelInput}
                onChange={(e) => setNewLabelInput(e.target.value)}
                placeholder="Etiqueta personalizada..."
                className="h-7 text-sm"
                onKeyDown={(e) => { if (e.key === 'Enter') handleAddCustomLabel() }}
              />
              <Button size="sm" variant="outline" className="h-7" onClick={handleAddCustomLabel}>
                <Plus className="h-3 w-3" />
              </Button>
            </div>
            {labels.filter((l) => !PRESET_LABELS.includes(l)).length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {labels.filter((l) => !PRESET_LABELS.includes(l)).map((label) => (
                  <Badge
                    key={label}
                    variant="secondary"
                    className="gap-1 pr-1"
                  >
                    {label}
                    <button onClick={() => handleToggleLabel(label)} className="hover:text-destructive">
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Descripcion
            </label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Agrega una descripción..."
              className="resize-none text-sm min-h-[80px]"
            />
          </div>

          <Separator />

          {/* Subtasks */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Subtareas
              </label>
              {subtasks.length > 0 && (
                <span className="text-xs text-muted-foreground">
                  {completedCount}/{subtasks.length}
                </span>
              )}
            </div>

            {subtasks.length > 0 && (
              <div className="space-y-1">
                <Progress value={progress} className="h-1.5" />
                <p className="text-xs text-muted-foreground text-right">{progress}% completado</p>
              </div>
            )}

            <div className="space-y-2">
              {subtasks.map((subtask) => (
                <div key={subtask.id} className="flex items-center gap-2 group">
                  <Checkbox
                    checked={subtask.completed}
                    onCheckedChange={() => handleToggleSubtask(subtask)}
                    className="shrink-0"
                  />
                  {editingSubtaskId === subtask.id ? (
                    <div className="flex-1 flex gap-1">
                      <Input
                        value={editingSubtaskTitle}
                        onChange={(e) => setEditingSubtaskTitle(e.target.value)}
                        className="h-7 text-sm flex-1"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleEditSubtask(subtask.id)
                          if (e.key === 'Escape') { setEditingSubtaskId(null); setEditingSubtaskTitle('') }
                        }}
                      />
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleEditSubtask(subtask.id)}>
                        <Check className="h-3 w-3" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => { setEditingSubtaskId(null); setEditingSubtaskTitle('') }}>
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ) : (
                    <>
                      <span className={`flex-1 text-sm ${subtask.completed ? 'line-through text-muted-foreground' : ''}`}>
                        {subtask.title}
                      </span>
                      <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-6 w-6"
                          onClick={() => { setEditingSubtaskId(subtask.id); setEditingSubtaskTitle(subtask.title) }}
                        >
                          <Pencil className="h-3 w-3" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-6 w-6 text-destructive hover:text-destructive"
                          onClick={() => handleDeleteSubtask(subtask.id)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <Input
                value={newSubtaskTitle}
                onChange={(e) => setNewSubtaskTitle(e.target.value)}
                placeholder="Nueva subtarea..."
                className="h-8 text-sm"
                onKeyDown={(e) => { if (e.key === 'Enter') handleAddSubtask() }}
              />
              <Button size="sm" variant="outline" className="h-8 shrink-0" onClick={handleAddSubtask}>
                <Plus className="h-3.5 w-3.5 mr-1" />
                Agregar
              </Button>
            </div>
          </div>

          <Separator />

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" size="sm" onClick={onClose}>
              Cancelar
            </Button>
            <Button size="sm" onClick={handleSave} disabled={isSaving}>
              {isSaving ? 'Guardando...' : 'Guardar cambios'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
