'use client'

import { useState } from 'react'
import { User } from '@supabase/supabase-js'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Plus, Users, User as UserIcon, LogOut, Copy, Check } from 'lucide-react'
import { BoardsList } from './boards-list'
import { WorkspaceCard } from './workspace-card'
import { createWorkspace, joinWorkspaceByCode } from '@/app/workspace/actions'
import { signOut } from '@/app/board/actions'
import type { Board, Workspace } from '@/lib/types'
import Image from 'next/image'
import { useRouter } from 'next/navigation'

interface DashboardViewProps {
  user: User
  initialPersonalBoards: Board[]
  initialWorkspaces: Workspace[]
}

export function DashboardView({ user, initialPersonalBoards, initialWorkspaces }: DashboardViewProps) {
  const router = useRouter()
  const [workspaces, setWorkspaces] = useState<Workspace[]>(initialWorkspaces)
  const [isCreatingWorkspace, setIsCreatingWorkspace] = useState(false)
  const [isJoiningWorkspace, setIsJoiningWorkspace] = useState(false)
  const [newWorkspaceName, setNewWorkspaceName] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [joinError, setJoinError] = useState('')
  const [createdWorkspace, setCreatedWorkspace] = useState<Workspace | null>(null)
  const [copied, setCopied] = useState(false)

  const handleCreateWorkspace = async () => {
    if (!newWorkspaceName.trim()) return
    const workspace = await createWorkspace(newWorkspaceName.trim())
    if (workspace) {
      setWorkspaces((prev) => [workspace, ...prev])
      setCreatedWorkspace(workspace)
      setNewWorkspaceName('')
    }
  }

  const handleJoinWorkspace = async () => {
    if (!joinCode.trim()) return
    setJoinError('')
    const result = await joinWorkspaceByCode(joinCode.trim())
    if (result.success) {
      setIsJoiningWorkspace(false)
      setJoinCode('')
      window.location.reload()
    } else {
      setJoinError(result.error || 'Error al unirse')
    }
  }

  const handleCopyCode = async (code: string) => {
    await navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleSignOut = async () => {
    await signOut()
    router.push('/auth/login')
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <Image
              src="/images/azocar-logo.png"
              alt="Azocar Project Manager"
              width={192}
              height={63}
              style={{ width: '192px', height: 'auto' }}
              className="object-contain"
              priority
            />
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">{user.email}</span>
            <Button variant="outline" size="sm" onClick={handleSignOut}>
              <LogOut className="mr-2 h-4 w-4" />
              Cerrar sesión
            </Button>
          </div>
        </div>
      </header>

      <main className="p-6">
        <Tabs defaultValue="personal" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="personal" className="gap-2">
              <UserIcon className="h-4 w-4" />
              Proyectos Personales
            </TabsTrigger>
            <TabsTrigger value="group" className="gap-2">
              <Users className="h-4 w-4" />
              Espacios de Trabajo
            </TabsTrigger>
          </TabsList>

          <TabsContent value="personal">
            <BoardsList initialBoards={initialPersonalBoards} />
          </TabsContent>

          <TabsContent value="group">
            <div className="space-y-6">
              <div className="flex gap-4">
                <Dialog open={isCreatingWorkspace} onOpenChange={(open) => {
                  setIsCreatingWorkspace(open)
                  if (!open) setCreatedWorkspace(null)
                }}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="mr-2 h-4 w-4" />
                      Crear Espacio de Trabajo
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>
                        {createdWorkspace ? 'Espacio creado' : 'Crear Espacio de Trabajo'}
                      </DialogTitle>
                      <DialogDescription>
                        {createdWorkspace 
                          ? 'Comparte este código con tu equipo para que puedan unirse.'
                          : 'Crea un espacio de trabajo para colaborar con tu equipo.'}
                      </DialogDescription>
                    </DialogHeader>
                    {createdWorkspace ? (
                      <div className="space-y-4">
                        <div className="rounded-lg bg-muted p-4 text-center">
                          <p className="text-sm text-muted-foreground mb-2">Código de acceso:</p>
                          <div className="flex items-center justify-center gap-2">
                            <span className="text-2xl font-mono font-bold tracking-wider">
                              {createdWorkspace.access_code}
                            </span>
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => handleCopyCode(createdWorkspace.access_code)}
                            >
                              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                            </Button>
                          </div>
                        </div>
                        <Button 
                          className="w-full" 
                          onClick={() => {
                            setIsCreatingWorkspace(false)
                            setCreatedWorkspace(null)
                          }}
                        >
                          Continuar
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="workspace-name">Nombre del espacio</Label>
                          <Input
                            id="workspace-name"
                            value={newWorkspaceName}
                            onChange={(e) => setNewWorkspaceName(e.target.value)}
                            placeholder="Ej: Equipo de Marketing"
                            onKeyDown={(e) => e.key === 'Enter' && handleCreateWorkspace()}
                          />
                        </div>
                        <Button className="w-full" onClick={handleCreateWorkspace}>
                          Crear espacio
                        </Button>
                      </div>
                    )}
                  </DialogContent>
                </Dialog>

                <Dialog open={isJoiningWorkspace} onOpenChange={setIsJoiningWorkspace}>
                  <DialogTrigger asChild>
                    <Button variant="outline">
                      <Users className="mr-2 h-4 w-4" />
                      Unirse con código
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Unirse a un Espacio de Trabajo</DialogTitle>
                      <DialogDescription>
                        Ingresa el código de acceso que te compartieron.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="join-code">Código de acceso</Label>
                        <Input
                          id="join-code"
                          value={joinCode}
                          onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                          placeholder="XXXXXX"
                          className="font-mono text-center text-lg tracking-wider"
                          maxLength={6}
                          onKeyDown={(e) => e.key === 'Enter' && handleJoinWorkspace()}
                        />
                        {joinError && (
                          <p className="text-sm text-destructive">{joinError}</p>
                        )}
                      </div>
                      <Button className="w-full" onClick={handleJoinWorkspace}>
                        Unirse al espacio
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>

              {workspaces.length === 0 ? (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Sin espacios de trabajo</CardTitle>
                    <CardDescription>
                      Crea un espacio de trabajo o únete a uno existente con un código de acceso.
                    </CardDescription>
                  </CardHeader>
                </Card>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {workspaces.map((workspace) => (
                    <WorkspaceCard 
                      key={workspace.id} 
                      workspace={workspace}
                      currentUserId={user.id}
                    />
                  ))}
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}
