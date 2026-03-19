'use client'

import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export function LogoutButton() {
  const router = useRouter()

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <button
      onClick={handleLogout}
      className="flex items-center space-x-2 text-sm font-semibold text-slate-500 hover:text-red-500 transition px-2 w-full text-left"
    >
      <span>🚪</span>
      <span>Sair</span>
    </button>
  )
}
