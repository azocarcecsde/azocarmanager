'use client'

import { useRouter } from 'next/navigation'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Users, Crown } from 'lucide-react'
import type { Workspace } from '@/lib/types'

interface WorkspaceCardProps {
  workspace: Workspace
  currentUserId: string
}

export function WorkspaceCard({ workspace, currentUserId }: WorkspaceCardProps) {
  const router = useRouter()
  const isOwner = workspace.owner_id === currentUserId

  return (
    <Card 
      className="cursor-pointer transition-all hover:shadow-md hover:border-primary/50"
      onClick={() => router.push(`/workspace/${workspace.id}`)}
    >
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              {workspace.name}
            </CardTitle>
            <CardDescription className="mt-1">
              Código: <span className="font-mono">{workspace.access_code}</span>
            </CardDescription>
          </div>
          {isOwner && (
            <Badge variant="secondary" className="gap-1">
              <Crown className="h-3 w-3" />
              Propietario
            </Badge>
          )}
        </div>
      </CardHeader>
    </Card>
  )
}
