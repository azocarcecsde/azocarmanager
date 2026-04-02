'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, LayoutDashboard, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import type { Board } from '@/lib/types'
import { createBoard, deleteBoard } from '@/app/board/actions'

interface BoardsListProps {
  initialBoards: Board[]
}

export function BoardsList({ initialBoards }: BoardsListProps) {
  const router = useRouter()
  const [boards, setBoards] = useState(initialBoards)
  const [isCreating, setIsCreating] = useState(false)
  const [newBoardName, setNewBoardName] = useState('')
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  const handleCreateBoard = async () => {
    if (!newBoardName.trim()) return
    setIsCreating(true)
    const newBoard = await createBoard(newBoardName.trim())
    if (newBoard) {
      setBoards((prev) => [newBoard, ...prev])
      setNewBoardName('')
      setIsDialogOpen(false)
      router.push(`/board/${newBoard.id}`)
    }
    setIsCreating(false)
  }

  const handleDeleteBoard = async (boardId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const success = await deleteBoard(boardId)
    if (success) {
      setBoards((prev) => prev.filter((b) => b.id !== boardId))
    }
  }

  return (
    <div className="space-y-6">
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogTrigger asChild>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Nuevo tablero
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Crear nuevo tablero</DialogTitle>
            <DialogDescription>
              Dale un nombre a tu nuevo tablero Kanban personal.
            </DialogDescription>
          </DialogHeader>
          <Input
            value={newBoardName}
            onChange={(e) => setNewBoardName(e.target.value)}
            placeholder="Nombre del tablero"
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreateBoard()
            }}
          />
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsDialogOpen(false)}
            >
              Cancelar
            </Button>
            <Button onClick={handleCreateBoard} disabled={isCreating}>
              {isCreating ? 'Creando...' : 'Crear tablero'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {boards.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <LayoutDashboard className="h-12 w-12 text-muted-foreground mb-4" />
          <h2 className="text-lg font-medium text-foreground mb-2">
            No tienes tableros todavía
          </h2>
          <p className="text-sm text-muted-foreground mb-4">
            Crea tu primer tablero para empezar a organizar tus tareas.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {boards.map((board) => (
            <Card
              key={board.id}
              className="cursor-pointer transition-colors hover:bg-muted/50 group"
              onClick={() => router.push(`/board/${board.id}`)}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-md bg-primary/10">
                      <LayoutDashboard className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-medium text-foreground">
                        {board.name}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {new Date(board.created_at).toLocaleDateString('es-ES', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                    onClick={(e) => handleDeleteBoard(board.id, e)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
