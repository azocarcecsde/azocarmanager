'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Label } from '@/components/ui/label'
import { 
  Plus, 
  ArrowLeft, 
  Users, 
  Copy, 
  Check, 
  Crown, 
  MoreVertical,
  LogOut,
  Trash2,
  UserMinus
} from 'lucide-react'
import { createBoard } from '@/app/board/actions'
import { leaveWorkspace, removeMember, deleteWorkspace } from '@/app/workspace/actions'
import type { Board, Workspace, WorkspaceMember } from '@/lib/types'

interface WorkspaceViewProps {
  workspace: Workspace
  boards: Board[]
  members: WorkspaceMember[]
  isOwner: boolean
  currentUserId: string
}

export function WorkspaceView({ 
  workspace, 
  boards: initialBoards, 
  members: initialMembers,
  isOwner,
  currentUserId
}: WorkspaceViewProps) {
  const router = useRouter()
  const [boards, setBoards] = useState<Board[]>(initialBoards)
  const [members, setMembers] = useState<WorkspaceMember[]>(initialMembers)
  const [isCreatingBoard, setIsCreatingBoard] = useState(false)
  const [newBoardName, setNewBoardName] = useState('')
  const [isMembersOpen, setIsMembersOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [isLeaving, setIsLeaving] = useState(false)

  const handleCreateBoard = async () => {
    if (!newBoardName.trim()) return
    const board = await createBoard(newBoardName.trim(), workspace.id)
    if (board) {
      setBoards((prev) => [board, ...prev])
      setNewBoardName('')
      setIsCreatingBoard(false)
    }
  }

  const handleCopyCode = async () => {
    await navigator.clipboard.writeText(workspace.access_code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleLeaveWorkspace = async () => {
    setIsLeaving(true)
    const success = await leaveWorkspace(workspace.id)
    if (success) {
      router.push('/board')
    }
    setIsLeaving(false)
  }

  const handleRemoveMember = async (memberId: string) => {
    const success = await removeMember(workspace.id, memberId)
    if (success) {
      setMembers((prev) => prev.filter((m) => m.id !== memberId))
    }
  }

  const handleDeleteWorkspace = async () => {
    if (confirm('¿Estás seguro de que deseas eliminar este espacio de trabajo? Esta acción no se puede deshacer.')) {
      const success = await deleteWorkspace(workspace.id)
      if (success) {
        router.push('/board')
      }
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" asChild>
              <Link href="/board">
                <ArrowLeft className="h-5 w-5" />
              </Link>
            </Button>
            <div className="flex items-center gap-3">
              <Users className="h-6 w-6 text-primary" />
              <div>
                <h1 className="text-xl font-semibold text-foreground">{workspace.name}</h1>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span>Código: <span className="font-mono">{workspace.access_code}</span></span>
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={handleCopyCode}>
                    {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  </Button>
                </div>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Dialog open={isMembersOpen} onOpenChange={setIsMembersOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Users className="mr-2 h-4 w-4" />
                  Miembros ({members.length + 1})
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Miembros del espacio</DialogTitle>
                  <DialogDescription>
                    Gestiona los miembros de este espacio de trabajo.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-3">
                  {/* Owner */}
                  <div className="flex items-center justify-between rounded-lg border p-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary font-medium">
                        {isOwner ? 'Tú' : 'P'}
                      </div>
                      <div>
                        <p className="font-medium">Propietario</p>
                        <p className="text-sm text-muted-foreground">
                          {isOwner ? 'Tú' : `Usuario ${workspace.owner_id.slice(0, 8)}...`}
                        </p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="gap-1">
                      <Crown className="h-3 w-3" />
                      Propietario
                    </Badge>
                  </div>

                  {/* Members */}
                  {members.map((member) => (
                    <div key={member.id} className="flex items-center justify-between rounded-lg border p-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-muted-foreground font-medium">
                          {member.user_id === currentUserId ? 'Tú' : member.user_email?.charAt(0).toUpperCase() || 'U'}
                        </div>
                        <div>
                          <p className="font-medium">
                            {member.user_id === currentUserId ? 'Tú' : 'Miembro'}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {member.user_email || `Usuario ${member.user_id.slice(0, 8)}...`}
                          </p>
                        </div>
                      </div>
                      {isOwner && member.user_id !== currentUserId && (
                        <Button 
                          variant="ghost" 
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleRemoveMember(member.id)}
                        >
                          <UserMinus className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  ))}

                  {members.length === 0 && !isOwner && (
                    <p className="text-center text-sm text-muted-foreground py-4">
                      No hay otros miembros en este espacio.
                    </p>
                  )}
                </div>
              </DialogContent>
            </Dialog>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {!isOwner && (
                  <DropdownMenuItem 
                    className="text-destructive focus:text-destructive"
                    onClick={handleLeaveWorkspace}
                    disabled={isLeaving}
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Salir del espacio
                  </DropdownMenuItem>
                )}
                {isOwner && (
                  <>
                    <DropdownMenuItem onClick={handleCopyCode}>
                      <Copy className="mr-2 h-4 w-4" />
                      Copiar código
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem 
                      className="text-destructive focus:text-destructive"
                      onClick={handleDeleteWorkspace}
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Eliminar espacio
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="p-6">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Tableros del espacio</h2>
          <Dialog open={isCreatingBoard} onOpenChange={setIsCreatingBoard}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Nuevo Tablero
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Crear nuevo tablero</DialogTitle>
                <DialogDescription>
                  Este tablero será visible para todos los miembros del espacio.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="board-name">Nombre del tablero</Label>
                  <Input
                    id="board-name"
                    value={newBoardName}
                    onChange={(e) => setNewBoardName(e.target.value)}
                    placeholder="Ej: Proyecto Q1"
                    onKeyDown={(e) => e.key === 'Enter' && handleCreateBoard()}
                  />
                </div>
                <Button className="w-full" onClick={handleCreateBoard}>
                  Crear tablero
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {boards.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Sin tableros</CardTitle>
              <CardDescription>
                Crea el primer tablero de este espacio de trabajo para comenzar a colaborar.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {boards.map((board) => (
              <Card 
                key={board.id} 
                className="cursor-pointer transition-all hover:shadow-md hover:border-primary/50"
                onClick={() => router.push(`/board/${board.id}`)}
              >
                <CardHeader>
                  <CardTitle className="text-lg">{board.name}</CardTitle>
                  <CardDescription>
                    Creado el {new Date(board.created_at).toLocaleDateString('es-ES')}
                  </CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
