'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export function ReviewProposalPanel({
  proposalId,
  currentStatus,
}: {
  proposalId: string
  currentStatus: string
}) {
  const router = useRouter()
  const supabase = createClient()

  const [loading, setLoading] = useState(false)
  const [score, setScore] = useState('')
  const [notes, setNotes] = useState('')
  const [rejectionReason, setRejectionReason] = useState('')
  const [action, setAction] = useState<'approve' | 'reject' | null>(null)

  async function handleSubmit(decision: 'approve' | 'reject') {
    if (decision === 'reject' && !rejectionReason.trim()) {
      alert('Informe o motivo da não aprovação.')
      return
    }

    setLoading(true)
    const { data: userData } = await supabase.auth.getUser()

    await supabase
      .from('proposals')
      .update({
        status: decision === 'approve' ? 'approved' : 'rejected',
        score: score ? parseFloat(score) : null,
        evaluator_notes: notes.trim() || null,
        rejection_reason: decision === 'reject' ? rejectionReason.trim() : null,
        evaluator_id: userData.user?.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', proposalId)

    router.refresh()
    setLoading(false)
    setAction(null)
  }

  // Mover para "em análise" ao abrir painel
  async function markInReview() {
    if (currentStatus !== 'submitted') return
    await supabase.from('proposals').update({ status: 'in_review' }).eq('id', proposalId)
    router.refresh()
  }

  return (
    <div className="bg-white border border-sky-200 rounded-2xl p-6 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-slate-800">Painel de Avaliação</h2>
        {currentStatus === 'submitted' && (
          <button
            onClick={markInReview}
            className="text-xs bg-amber-50 text-amber-700 font-semibold px-3 py-1.5 rounded-lg hover:bg-amber-100 transition"
          >
            Marcar como Em Análise
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="text-sm font-semibold text-slate-700">
            Nota (0 a 10)
          </label>
          <input
            type="number"
            min="0"
            max="10"
            step="0.1"
            placeholder="Ex: 8.5"
            value={score}
            onChange={(e) => setScore(e.target.value)}
            className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm font-mono"
          />
        </div>
        <div className="space-y-1">
          <label className="text-sm font-semibold text-slate-700">
            Parecer do Avaliador
          </label>
          <textarea
            placeholder="Observações e parecer técnico..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm resize-none"
          />
        </div>
      </div>

      {action === 'reject' && (
        <div className="space-y-1">
          <label className="text-sm font-semibold text-red-700">
            Motivo da Não Aprovação <span className="text-red-500">*</span>
          </label>
          <textarea
            placeholder="Descreva detalhadamente o motivo pelo qual a proposta não foi aprovada..."
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            rows={3}
            className="w-full border border-red-200 focus:border-red-500 focus:ring-1 focus:ring-red-500 px-4 py-2.5 rounded-xl transition outline-none text-sm resize-none"
            autoFocus
          />
        </div>
      )}

      <div className="flex items-center gap-3 justify-end border-t border-slate-100 pt-4">
        {action === 'reject' && (
          <button
            onClick={() => setAction(null)}
            className="px-4 py-2 rounded-xl border border-slate-300 text-slate-600 font-semibold text-sm hover:bg-slate-50 transition"
          >
            Cancelar
          </button>
        )}

        {action !== 'reject' && (
          <button
            onClick={() => setAction('reject')}
            disabled={loading}
            className="px-4 py-2 rounded-xl border border-red-300 text-red-600 font-semibold text-sm hover:bg-red-50 transition disabled:opacity-50"
          >
            Não Aprovar
          </button>
        )}

        <button
          onClick={() =>
            action === 'reject' ? handleSubmit('reject') : handleSubmit('approve')
          }
          disabled={loading}
          className={`px-5 py-2 rounded-xl font-semibold text-sm shadow-sm transition disabled:opacity-50 text-white ${
            action === 'reject'
              ? 'bg-red-600 hover:bg-red-700'
              : 'bg-emerald-600 hover:bg-emerald-700'
          }`}
        >
          {loading
            ? 'Salvando...'
            : action === 'reject'
            ? 'Confirmar Rejeição'
            : 'Aprovar Projeto'}
        </button>
      </div>
    </div>
  )
}
