import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { SidebarNav } from '@/components/layout/SidebarNav'
import { LogoutButton } from '@/components/layout/LogoutButton'
import { getInitials } from '@/lib/utils'
import type { Profile } from '@/types/database'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role, avatar_url')
    .eq('id', user.id)
    .single<Pick<Profile, 'full_name' | 'role' | 'avatar_url'>>()

  const displayName = profile?.full_name || user.email || 'Usuário'
  const initials = getInitials(profile?.full_name || user.email)

  const roleLabels: Record<string, string> = {
    admin: 'Administrador',
    proponente: 'Proponente',
    avaliador: 'Avaliador',
    gabinete: 'Gabinete',
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#020617] flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col fixed inset-y-0 h-full p-5 space-y-6 z-50">
        {/* Logo */}
        <div className="px-1">
          <div className="font-black text-sky-600 text-lg tracking-tight">Viva+ Santos</div>
          <div className="text-xs text-slate-400 font-medium mt-0.5">SECULT Santos</div>
        </div>

        {/* Navigation */}
        <SidebarNav />

        {/* User info + logout */}
        <div className="border-t border-slate-100 pt-4 space-y-3">
          <div className="flex items-center space-x-3 px-1">
            <div className="w-8 h-8 rounded-full bg-sky-100 flex items-center justify-center font-bold text-xs text-sky-700 shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-800 truncate">{displayName}</div>
              <div className="text-xs text-slate-400 truncate">
                {roleLabels[profile?.role ?? ''] ?? profile?.role ?? ''}
              </div>
            </div>
          </div>
          <LogoutButton />
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 pl-64">
        <main className="p-8 space-y-6">{children}</main>
      </div>
    </div>
  )
}
