import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatExecutionMonths,
  proposalStatusColor,
} from '@/lib/utils'
import {
  PROPOSAL_STATUS_LABELS,
  type Proposal,
} from '@/types/database'
import { ReviewProposalPanel } from './ReviewProposalPanel'

export default async function ProjetoDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user!.id)
    .single()

  const isAdmin = profile?.role === 'admin' || profile?.role === 'gabinete'
  const isEvaluator = isAdmin || profile?.role === 'avaliador'

  const { data: proposal } = await supabase
    .from('proposals')
    .select(
      '*, notices(id, title, notice_number, budget, max_budget_per_proposal, status), cultural_agents(legal_name, type, document_number, bio)'
    )
    .eq('id', params.id)
    .single()

  if (!proposal) notFound()

  const p = proposal as Proposal & {
    notices: {
      id: string
      title: string
      notice_number: string | null
      budget: number | null
      max_budget_per_proposal: number | null
      status: string
    }
    cultural_agents: {
      legal_name: string | null
      type: string
      document_number: string
      bio: string | null
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <Link href="/dashboard/projetos" className="hover:text-sky-600 transition">
          Projetos
        </Link>
        <span>/</span>
        <span className="text-slate-800 font-semibold truncate max-w-xs">{p.title}</span>
      </div>

      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-xl font-black text-slate-900">{p.title}</h1>
          <span
            className={`text-xs font-bold px-3 py-1.5 rounded-lg shrink-0 ${proposalStatusColor[p.status]}`}
          >
            {PROPOSAL_STATUS_LABELS[p.status]}
          </span>
        </div>

        {/* Edital vinculado */}
        <div className="bg-slate-50 rounded-xl px-4 py-3 text-sm space-y-1">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Edital</div>
          <Link
            href={`/dashboard/editais/${p.notices?.id}`}
            className="font-semibold text-sky-700 hover:underline"
          >
            {p.notices?.title}
            {p.notices?.notice_number ? ` — ${p.notices.notice_number}` : ''}
          </Link>
        </div>

        {/* Informações da proposta */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <InfoCell label="Agente Proponente" value={p.cultural_agents?.legal_name ?? '—'} />
          <InfoCell label="Tipo" value={p.cultural_agents?.type ?? '—'} />
          <InfoCell label="Valor Solicitado" value={formatCurrency(p.budget_requested)} />
          <InfoCell
            label="Período de Execução"
            value={formatExecutionMonths(p.execution_months)}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 border-t border-slate-100 pt-4">
          <InfoCell label="Inscrito em" value={formatDateTime(p.submitted_at ?? p.created_at)} />
          {p.reviewed_at && (
            <InfoCell label="Analisado em" value={formatDateTime(p.reviewed_at)} />
          )}
          <InfoCell
            label="CPF/CNPJ"
            value={p.cultural_agents?.document_number ?? '—'}
          />
        </div>

        {/* Descrição */}
        {p.description && (
          <div className="border-t border-slate-100 pt-4">
            <div className="text-xs font-bold text-slate-400 uppercase mb-2">
              Descrição / Justificativa
            </div>
            <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
              {p.description}
            </p>
          </div>
        )}

        {/* Resultado da avaliação */}
        {(p.status === 'approved' || p.status === 'rejected') && (
          <div
            className={`border-t pt-4 ${
              p.status === 'approved' ? 'border-emerald-100' : 'border-red-100'
            }`}
          >
            <div className="text-xs font-bold text-slate-400 uppercase mb-2">
              Resultado da Avaliação
            </div>
            <div className="space-y-2">
              {p.score != null && (
                <div>
                  <span className="text-sm text-slate-600">Nota: </span>
                  <span className="font-bold text-sky-700 text-lg">{p.score.toFixed(1)}</span>
                  <span className="text-slate-400 text-sm">/10</span>
                </div>
              )}
              {p.evaluator_notes && (
                <div>
                  <div className="text-xs text-slate-400 font-medium mb-1">Parecer do Avaliador</div>
                  <p className="text-sm text-slate-700 bg-slate-50 rounded-lg px-4 py-3">
                    {p.evaluator_notes}
                  </p>
                </div>
              )}
              {p.rejection_reason && (
                <div>
                  <div className="text-xs text-slate-400 font-medium mb-1">Motivo da Não Aprovação</div>
                  <p className="text-sm text-red-700 bg-red-50 rounded-lg px-4 py-3">
                    {p.rejection_reason}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Painel de avaliação (somente avaliadores/admin) */}
      {isEvaluator && (p.status === 'submitted' || p.status === 'in_review') && (
        <ReviewProposalPanel proposalId={p.id} currentStatus={p.status} />
      )}
    </div>
  )
}

function InfoCell({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs font-bold text-slate-400 uppercase mb-1">{label}</div>
      <div className="text-sm font-semibold text-slate-800">{value}</div>
    </div>
  )
}
