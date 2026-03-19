'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export function CloseNoticeButton({ noticeId }: { noticeId: string }) {
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleClose() {
    if (!confirm('Encerrar as inscrições deste edital? Esta ação não pode ser desfeita.')) return
    setLoading(true)
    const supabase = createClient()
    await supabase.from('notices').update({ status: 'closed' }).eq('id', noticeId)
    router.refresh()
    setLoading(false)
  }

  return (
    <button
      onClick={handleClose}
      disabled={loading}
      className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition disabled:opacity-50"
    >
      {loading ? 'Encerrando...' : 'Encerrar Inscrições'}
    </button>
  )
}
