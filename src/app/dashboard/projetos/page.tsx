import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { formatCurrency, formatDate, proposalStatusColor } from '@/lib/utils'
import { PROPOSAL_STATUS_LABELS, type ProposalStatus } from '@/types/database'

const statusOrder: ProposalStatus[] = ['in_review', 'submitted', 'approved', 'rejected']

export default async function ProjetosPage() {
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

  // Buscar propostas com relações
  const { data: proposals, error } = await supabase
    .from('proposals')
    .select('*, notices(title, notice_number, status), cultural_agents(legal_name, type)')
    .order('created_at', { ascending: false })

  if (error) console.error('Erro ao buscar propostas:', error)

  const all = proposals ?? []

  // Separar por status para painéis contextuais
  const grouped = statusOrder.reduce(
    (acc, status) => {
      acc[status] = all.filter((p: any) => p.status === status)
      return acc
    },
    {} as Record<string, any[]>
  )

  const emRevisao = grouped['in_review'] ?? []
  const inscritas = grouped['submitted'] ?? []
  const aprovados = grouped['approved'] ?? []
  const rejeitados = grouped['rejected'] ?? []

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">Projetos</h1>
          <p className="text-sm text-slate-500 mt-1">
            Propostas inscritas nos editais e chamamentos públicos
          </p>
        </div>
        <Link
          href="/dashboard/projetos/novo"
          className="bg-sky-600 hover:bg-sky-700 text-white font-semibold px-4 py-2 rounded-xl transition shadow-sm text-sm"
        >
          + Novo Projeto
        </Link>
      </div>

      {/* Resumo de pipeline */}
      {all.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {statusOrder.map((status) => {
            const count = grouped[status]?.length ?? 0
            return (
              <div
                key={status}
                className={`rounded-xl px-4 py-3 ${proposalStatusColor[status]} bg-opacity-60`}
              >
                <div className="text-2xl font-black tabular-nums">{count}</div>
                <div className="text-xs font-semibold mt-0.5">
                  {PROPOSAL_STATUS_LABELS[status]}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {all.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center space-y-3 shadow-sm">
          <div className="text-5xl">📋</div>
          <div className="font-bold text-slate-700 text-lg">Nenhum projeto inscrito</div>
          <p className="text-sm text-slate-400 max-w-sm mx-auto">
            Os projetos inscritos nos editais aparecerão aqui.
          </p>
          <Link
            href="/dashboard/projetos/novo"
            className="inline-block mt-2 bg-sky-600 hover:bg-sky-700 text-white font-semibold px-6 py-2.5 rounded-xl transition text-sm"
          >
            Inscrever um Projeto
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Em análise — prioridade */}
          {emRevisao.length > 0 && (
            <Section
              title="Em Análise"
              count={emRevisao.length}
              proposals={emRevisao}
              isEvaluator={isEvaluator}
            />
          )}

          {/* Inscritas */}
          {inscritas.length > 0 && (
            <Section
              title="Aguardando Análise"
              count={inscritas.length}
              proposals={inscritas}
              isEvaluator={isEvaluator}
            />
          )}

          {/* Aprovadas */}
          {aprovados.length > 0 && (
            <Section
              title="Aprovadas"
              count={aprovados.length}
              proposals={aprovados}
              isEvaluator={isEvaluator}
            />
          )}

          {/* Rejeitadas */}
          {rejeitados.length > 0 && (
            <Section
              title="Não Aprovadas"
              count={rejeitados.length}
              proposals={rejeitados}
              isEvaluator={isEvaluator}
              collapsed
            />
          )}
        </div>
      )}
    </div>
  )
}

function Section({
  title,
  count,
  proposals,
  isEvaluator,
  collapsed = false,
}: {
  title: string
  count: number
  proposals: any[]
  isEvaluator: boolean
  collapsed?: boolean
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider">
        {title} ({count})
      </h2>
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">Projeto</th>
              <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">Edital</th>
              <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">Agente</th>
              <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">Valor</th>
              {isEvaluator && (
                <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">Nota</th>
              )}
              <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">Status</th>
              <th className="px-6 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {proposals.map((p: any) => (
              <tr key={p.id} className="hover:bg-slate-50 transition">
                <td className="px-6 py-4">
                  <div className="font-semibold text-slate-800 text-sm">{p.title}</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {formatDate(p.created_at)}
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-slate-600 max-w-[200px]">
                  <div className="truncate">{p.notices?.title ?? '—'}</div>
                  {p.notices?.notice_number && (
                    <div className="text-xs font-mono text-slate-400">{p.notices.notice_number}</div>
                  )}
                </td>
                <td className="px-6 py-4 text-sm text-slate-600">
                  {p.cultural_agents?.legal_name ?? '—'}
                </td>
                <td className="px-6 py-4 text-sm font-mono text-slate-600">
                  {formatCurrency(p.budget_requested)}
                </td>
                {isEvaluator && (
                  <td className="px-6 py-4 text-sm">
                    {p.score != null ? (
                      <span className="font-bold text-sky-700">{p.score.toFixed(1)}</span>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </td>
                )}
                <td className="px-6 py-4">
                  <span
                    className={`text-xs font-semibold px-2 py-1 rounded-lg ${proposalStatusColor[p.status as ProposalStatus]}`}
                  >
                    {PROPOSAL_STATUS_LABELS[p.status as ProposalStatus]}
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
    </section>
  )
}
