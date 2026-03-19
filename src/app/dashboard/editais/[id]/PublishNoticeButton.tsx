'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export function PublishNoticeButton({ noticeId }: { noticeId: string }) {
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handlePublish() {
    if (!confirm('Publicar este edital? Ele ficará visível para inscrições imediatamente.')) return
    setLoading(true)
    const supabase = createClient()
    await supabase.from('notices').update({ status: 'open' }).eq('id', noticeId)
    router.refresh()
    setLoading(false)
  }

  return (
    <button
      onClick={handlePublish}
      disabled={loading}
      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition disabled:opacity-50"
    >
      {loading ? 'Publicando...' : 'Publicar'}
    </button>
  )
}
