'use server'

import { createClient } from '@/lib/supabase/server'
import type { Workspace, WorkspaceMember, WorkspaceWithMembers } from '@/lib/types'

function generateAccessCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}

export async function createWorkspace(name: string): Promise<Workspace | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const accessCode = generateAccessCode()

  const { data, error } = await supabase
    .from('workspaces')
    .insert({ owner_id: user.id, name, access_code: accessCode })
    .select()
    .single()

  if (error) {
    console.error('Error creating workspace:', error)
    return null
  }
  return data
}

export async function getWorkspaces(): Promise<Workspace[]> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data, error } = await supabase
    .from('workspaces')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching workspaces:', error)
    return []
  }
  return data || []
}

export async function getWorkspaceWithMembers(workspaceId: string): Promise<WorkspaceWithMembers | null> {
  const supabase = await createClient()
  
  const { data: workspace, error: wsError } = await supabase
    .from('workspaces')
    .select('*')
    .eq('id', workspaceId)
    .single()

  if (wsError || !workspace) {
    console.error('Error fetching workspace:', wsError)
    return null
  }

  const { data: members, error: memError } = await supabase
    .from('workspace_members')
    .select('*')
    .eq('workspace_id', workspaceId)

  if (memError) {
    console.error('Error fetching members:', memError)
    return { ...workspace, members: [] }
  }

  // Get user emails for members
  const membersWithEmails: WorkspaceMember[] = []
  for (const member of members || []) {
    const { data: userData } = await supabase.auth.admin.getUserById(member.user_id).catch(() => ({ data: null }))
    membersWithEmails.push({
      ...member,
      user_email: userData?.user?.email || 'Usuario'
    })
  }

  return { ...workspace, members: membersWithEmails }
}

export async function joinWorkspaceByCode(accessCode: string): Promise<{ success: boolean; workspaceId?: string; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { success: false, error: 'No autenticado' }

  // Find workspace by code
  const { data: workspace, error: wsError } = await supabase
    .from('workspaces')
    .select('id, owner_id')
    .eq('access_code', accessCode.toUpperCase())
    .single()

  if (wsError || !workspace) {
    return { success: false, error: 'Código de acceso inválido' }
  }

  // Check if user is already owner
  if (workspace.owner_id === user.id) {
    return { success: false, error: 'Ya eres el propietario de este espacio' }
  }

  // Check if already a member
  const { data: existingMember } = await supabase
    .from('workspace_members')
    .select('id')
    .eq('workspace_id', workspace.id)
    .eq('user_id', user.id)
    .single()

  if (existingMember) {
    return { success: false, error: 'Ya eres miembro de este espacio' }
  }

  // Add as member
  const { error: joinError } = await supabase
    .from('workspace_members')
    .insert({ workspace_id: workspace.id, user_id: user.id })

  if (joinError) {
    console.error('Error joining workspace:', joinError)
    return { success: false, error: 'Error al unirse al espacio' }
  }

  return { success: true, workspaceId: workspace.id }
}

export async function leaveWorkspace(workspaceId: string): Promise<boolean> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return false

  const { error } = await supabase
    .from('workspace_members')
    .delete()
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)

  if (error) {
    console.error('Error leaving workspace:', error)
    return false
  }
  return true
}

export async function removeMember(workspaceId: string, memberId: string): Promise<boolean> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return false

  // Verify user is owner
  const { data: workspace } = await supabase
    .from('workspaces')
    .select('owner_id')
    .eq('id', workspaceId)
    .single()

  if (!workspace || workspace.owner_id !== user.id) {
    return false
  }

  const { error } = await supabase
    .from('workspace_members')
    .delete()
    .eq('id', memberId)

  if (error) {
    console.error('Error removing member:', error)
    return false
  }
  return true
}

export async function deleteWorkspace(workspaceId: string): Promise<boolean> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return false

  const { error } = await supabase
    .from('workspaces')
    .delete()
    .eq('id', workspaceId)
    .eq('owner_id', user.id)

  if (error) {
    console.error('Error deleting workspace:', error)
    return false
  }
  return true
}

export async function getWorkspaceBoards(workspaceId: string) {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('boards')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching workspace boards:', error)
    return []
  }
  return data || []
}

export async function isWorkspaceOwner(workspaceId: string): Promise<boolean> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return false

  const { data } = await supabase
    .from('workspaces')
    .select('owner_id')
    .eq('id', workspaceId)
    .single()

  return data?.owner_id === user.id
}

export async function getWorkspaceMembersWithEmails(workspaceId: string): Promise<WorkspaceMember[]> {
  const supabase = await createClient()
  
  const { data: members, error } = await supabase
    .from('workspace_members')
    .select('*')
    .eq('workspace_id', workspaceId)

  if (error || !members) {
    console.error('Error fetching members:', error)
    return []
  }

  // Get emails using RPC or admin API
  const membersWithEmails: WorkspaceMember[] = []
  for (const member of members) {
    // Since we can't use admin API from server actions easily,
    // we'll use the user's profile or just show partial info
    membersWithEmails.push({
      ...member,
      user_email: `Usuario ${member.user_id.slice(0, 8)}...`
    })
  }

  return membersWithEmails
}
