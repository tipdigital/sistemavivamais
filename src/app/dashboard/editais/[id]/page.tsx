import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import {
  formatCurrency,
  formatDateTime,
  formatDate,
  noticeStatusColor,
  proposalStatusColor,
  isNoticeInRegistrationPeriod,
  daysUntil,
} from '@/lib/utils'
import {
  NOTICE_STATUS_LABELS,
  NOTICE_TYPE_LABELS,
  PROPOSAL_STATUS_LABELS,
  type Notice,
  type Proposal,
} from '@/types/database'
import { PublishNoticeButton } from './PublishNoticeButton'
import { CloseNoticeButton } from './CloseNoticeButton'

export default async function EditalDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const supabase = createClient()

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .single()

  const isAdmin = profile?.role === 'admin' || profile?.role === 'gabinete'
  const isEvaluator = isAdmin || profile?.role === 'avaliador'

  const { data: notice } = await supabase
    .from('notices')
    .select('*')
    .eq('id', params.id)
    .single<Notice>()

  if (!notice) notFound()

  // Propostas deste edital
  const { data: proposals } = await supabase
    .from('proposals')
    .select('*, cultural_agents(legal_name, type, document_number)')
    .eq('notice_id', params.id)
    .order('created_at', { ascending: false })

  const proposalList = (proposals ?? []) as (Proposal & {
    cultural_agents: { legal_name: string; type: string; document_number: string }
  })[]

  const inPeriod = isNoticeInRegistrationPeriod(notice)
  const daysLeft = daysUntil(notice.registration_end)

  // Contadores por status
  const countByStatus = proposalList.reduce(
    (acc, p) => {
      acc[p.status] = (acc[p.status] ?? 0) + 1
      return acc
    },
    {} as Record<string, number>
  )

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <Link href="/dashboard/editais" className="hover:text-sky-600 transition">
          Editais
        </Link>
        <span>/</span>
        <span className="text-slate-800 font-semibold truncate max-w-xs">{notice.title}</span>
      </div>

      {/* Header do edital */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap text-xs text-slate-400 font-medium">
              <span className="uppercase tracking-wider">
                {NOTICE_TYPE_LABELS[notice.notice_type] ?? notice.notice_type}
              </span>
              {notice.notice_number && (
                <span className="font-mono">{notice.notice_number}</span>
              )}
            </div>
            <h1 className="text-xl font-black text-slate-900">{notice.title}</h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`text-xs font-bold px-3 py-1.5 rounded-lg ${noticeStatusColor[notice.status]}`}
            >
              {NOTICE_STATUS_LABELS[notice.status]}
            </span>

            {isAdmin && notice.status === 'draft' && (
              <PublishNoticeButton noticeId={notice.id} />
            )}
            {isAdmin && notice.status === 'open' && (
              <CloseNoticeButton noticeId={notice.id} />
            )}
          </div>
        </div>

        {/* Status de prazo */}
        {notice.status === 'open' && (
          <div
            className={`text-sm font-semibold rounded-lg px-4 py-2 ${
              inPeriod
                ? daysLeft <= 7
                  ? 'bg-red-50 text-red-700'
                  : 'bg-emerald-50 text-emerald-700'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {inPeriod
              ? daysLeft === 0
                ? '⚠️ Inscrições encerram hoje!'
                : daysLeft <= 7
                ? `⚠️ ${daysLeft} dia(s) para encerrar as inscrições`
                : `✅ Inscrições abertas — ${daysLeft} dias restantes`
              : new Date() < new Date(notice.registration_start)
              ? `📅 Inscrições abertas em ${formatDate(notice.registration_start)}`
              : '🔒 Período de inscrições encerrado'}
          </div>
        )}

        {/* Descrição */}
        {notice.description && (
          <p className="text-slate-600 text-sm leading-relaxed">{notice.description}</p>
        )}

        {/* Grid de informações */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
          <InfoCell label="Orçamento Total" value={formatCurrency(notice.budget)} />
          <InfoCell
            label="Teto por Proposta"
            value={formatCurrency(notice.max_budget_per_proposal)}
          />
          <InfoCell
            label="Vagas"
            value={notice.total_slots ? `${notice.total_slots} vagas` : '—'}
          />
          <InfoCell
            label="Resultado"
            value={notice.result_date ? formatDate(notice.result_date) : '—'}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-100 pt-4">
          <InfoCell
            label="Abertura das Inscrições"
            value={formatDateTime(notice.registration_start)}
          />
          <InfoCell
            label="Encerramento das Inscrições"
            value={formatDateTime(notice.registration_end)}
          />
        </div>

        {notice.target_audience && (
          <div className="border-t border-slate-100 pt-4">
            <div className="text-xs font-bold text-slate-400 uppercase mb-1">Público-alvo</div>
            <p className="text-sm text-slate-700">{notice.target_audience}</p>
          </div>
        )}

        {notice.criteria && (
          <div className="border-t border-slate-100 pt-4">
            <div className="text-xs font-bold text-slate-400 uppercase mb-1">
              Critérios de Avaliação
            </div>
            <p className="text-sm text-slate-700 whitespace-pre-line">{notice.criteria}</p>
          </div>
        )}
      </div>

      {/* Propostas */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-slate-800 text-lg">
            Propostas Inscritas ({proposalList.length})
          </h2>
          {inPeriod && (
            <Link
              href={`/dashboard/projetos/novo?notice_id=${notice.id}`}
              className="bg-sky-600 hover:bg-sky-700 text-white font-semibold px-4 py-2 rounded-xl transition shadow-sm text-sm"
            >
              + Inscrever Projeto
            </Link>
          )}
        </div>

        {/* Resumo por status */}
        {proposalList.length > 0 && (
          <div className="flex items-center gap-3 flex-wrap text-xs font-semibold">
            {Object.entries(countByStatus).map(([status, count]) => (
              <span
                key={status}
                className={`px-2 py-1 rounded-lg ${proposalStatusColor[status as keyof typeof proposalStatusColor]}`}
              >
                {PROPOSAL_STATUS_LABELS[status as keyof typeof PROPOSAL_STATUS_LABELS] ?? status}:{' '}
                {count}
              </span>
            ))}
          </div>
        )}

        {proposalList.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
            <div className="text-3xl">📋</div>
            <div className="text-slate-500 text-sm">Nenhuma proposta inscrita ainda.</div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">Projeto</th>
                  <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">Agente</th>
                  <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">Valor Solicitado</th>
                  {isEvaluator && (
                    <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">Nota</th>
                  )}
                  <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">Status</th>
                  <th className="px-6 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {proposalList.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-800 text-sm">{p.title}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {p.cultural_agents?.legal_name ?? '—'}
                    </td>
                    <td className="px-6 py-4 text-sm font-mono text-slate-600">
                      {formatCurrency(p.budget_requested)}
                    </td>
                    {isEvaluator && (
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {p.score != null ? (
                          <span className="font-bold text-sky-700">{p.score.toFixed(1)}</span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    )}
                    <td className="px-6 py-4">
                      <span
                        className={`text-xs font-semibold px-2 py-1 rounded-lg ${proposalStatusColor[p.status]}`}
                      >
                        {PROPOSAL_STATUS_LABELS[p.status]}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        href={`/dashboard/projetos/${p.id}`}
                        className="text-xs text-sky-600 hover:underline font-semibold"
                      >
                        Ver
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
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
