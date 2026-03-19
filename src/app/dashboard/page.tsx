import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import {
  formatCurrency,
  formatRelativeDate,
  noticeStatusColor,
  proposalStatusColor,
} from '@/lib/utils'
import {
  NOTICE_STATUS_LABELS,
  PROPOSAL_STATUS_LABELS,
  type AuditLog,
} from '@/types/database'

export default async function DashboardPage() {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, full_name')
    .eq('id', user!.id)
    .single()

  const isAdmin = profile?.role === 'admin' || profile?.role === 'gabinete'

  // ─── Métricas paralelizadas ────────────────────────────────
  const [
    { count: totalAgentes },
    { count: agentesVerificados },
    { count: totalEditais },
    { count: editaisAbertos },
    { count: totalProjetos },
    { count: projetosAprovados },
    { count: totalEventos },
    { count: eventosConfirmados },
    { data: recentProposals },
    { data: nextEvents },
    { data: recentActivity },
  ] = await Promise.all([
    supabase.from('cultural_agents').select('*', { count: 'exact', head: true }),
    supabase.from('cultural_agents').select('*', { count: 'exact', head: true }).eq('verified', true),
    supabase.from('notices').select('*', { count: 'exact', head: true }),
    supabase.from('notices').select('*', { count: 'exact', head: true }).eq('status', 'open'),
    supabase.from('proposals').select('*', { count: 'exact', head: true }),
    supabase.from('proposals').select('*', { count: 'exact', head: true }).eq('status', 'approved'),
    supabase.from('events').select('*', { count: 'exact', head: true }),
    supabase.from('events').select('*', { count: 'exact', head: true }).eq('status', 'confirmed'),
    // Últimas propostas
    supabase
      .from('proposals')
      .select('id, title, status, created_at, notices(title)')
      .order('created_at', { ascending: false })
      .limit(5),
    // Próximos eventos confirmados
    supabase
      .from('events')
      .select('id, title, start_time, spaces(name)')
      .eq('status', 'confirmed')
      .gte('start_time', new Date().toISOString())
      .order('start_time', { ascending: true })
      .limit(4),
    // Atividade recente (audit logs)
    isAdmin
      ? supabase
          .from('audit_logs')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(8)
      : { data: [] as AuditLog[] },
  ])

  // Labels amigáveis para auditoria
  const auditTableLabels: Record<string, string> = {
    cultural_agents: 'Agente Cultural',
    spaces: 'Espaço',
    notices: 'Edital',
    proposals: 'Proposta',
    events: 'Evento',
    space_bookings: 'Reserva',
  }
  const auditActionLabels: Record<string, string> = {
    INSERT: 'cadastrou',
    UPDATE: 'atualizou',
    DELETE: 'excluiu',
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900">
          Visão Geral
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Resumo operacional da Secretaria de Cultura
        </p>
      </div>

      {/* Cards de métricas */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          value={totalAgentes ?? 0}
          sub={`${agentesVerificados ?? 0} verificados`}
          label="Agentes Culturais"
          icon="👥"
          href="/dashboard/agentes"
          color="sky"
        />
        <MetricCard
          value={editaisAbertos ?? 0}
          sub={`${totalEditais ?? 0} no total`}
          label="Editais Abertos"
          icon="📄"
          href="/dashboard/editais"
          color="emerald"
        />
        <MetricCard
          value={totalProjetos ?? 0}
          sub={`${projetosAprovados ?? 0} aprovados`}
          label="Projetos Inscritos"
          icon="📋"
          href="/dashboard/projetos"
          color="violet"
        />
        <MetricCard
          value={eventosConfirmados ?? 0}
          sub={`${totalEventos ?? 0} no total`}
          label="Eventos Confirmados"
          icon="📅"
          href="/dashboard/eventos"
          color="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Últimas Propostas */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <h2 className="font-bold text-slate-800">Propostas Recentes</h2>
            <Link
              href="/dashboard/projetos"
              className="text-xs text-sky-600 hover:underline font-semibold"
            >
              Ver todas
            </Link>
          </div>
          {!recentProposals || recentProposals.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm">
              Nenhuma proposta ainda.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentProposals.map((p: any) => (
                <div key={p.id} className="px-6 py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-800 truncate">{p.title}</div>
                    <div className="text-xs text-slate-400 truncate mt-0.5">
                      {p.notices?.title ?? 'Sem edital'}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-semibold px-2 py-1 rounded-lg shrink-0 ${proposalStatusColor[p.status as keyof typeof proposalStatusColor]}`}
                  >
                    {PROPOSAL_STATUS_LABELS[p.status as keyof typeof PROPOSAL_STATUS_LABELS] ?? p.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Próximos Eventos */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <h2 className="font-bold text-slate-800">Próximos Eventos</h2>
            <Link
              href="/dashboard/eventos"
              className="text-xs text-sky-600 hover:underline font-semibold"
            >
              Ver agenda
            </Link>
          </div>
          {!nextEvents || nextEvents.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm">
              Nenhum evento próximo confirmado.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {nextEvents.map((e: any) => (
                <div key={e.id} className="px-6 py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-800 truncate">{e.title}</div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {e.spaces?.name ?? 'Local não definido'}
                    </div>
                  </div>
                  <div className="text-xs text-slate-500 shrink-0 text-right">
                    <div className="font-semibold text-slate-700">
                      {new Intl.DateTimeFormat('pt-BR', {
                        day: '2-digit',
                        month: 'short',
                      }).format(new Date(e.start_time))}
                    </div>
                    <div>
                      {new Intl.DateTimeFormat('pt-BR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      }).format(new Date(e.start_time))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Log de atividade (somente admin/gabinete) */}
      {isAdmin && recentActivity && recentActivity.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="font-bold text-slate-800">Atividade Recente do Sistema</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {recentActivity.map((log: any) => (
              <div key={log.id} className="px-6 py-3 flex items-center justify-between gap-4 text-sm">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-slate-300 font-mono text-xs shrink-0">
                    {auditActionLabels[log.action] ?? log.action}
                  </span>
                  <span className="text-slate-600">
                    <strong>{auditTableLabels[log.table_name] ?? log.table_name}</strong>
                    {log.action === 'INSERT' && log.new_data?.title
                      ? `: "${log.new_data.title}"`
                      : ''}
                  </span>
                </div>
                <span className="text-xs text-slate-400 shrink-0">
                  {formatRelativeDate(log.created_at)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Componente card de métrica ───────────────────────────────
function MetricCard({
  value,
  sub,
  label,
  icon,
  href,
  color,
}: {
  value: number
  sub: string
  label: string
  icon: string
  href: string
  color: 'sky' | 'emerald' | 'violet' | 'amber'
}) {
  const colorClasses = {
    sky: 'text-sky-600 bg-sky-50',
    emerald: 'text-emerald-600 bg-emerald-50',
    violet: 'text-violet-600 bg-violet-50',
    amber: 'text-amber-600 bg-amber-50',
  }

  return (
    <Link
      href={href}
      className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition group"
    >
      <div className="flex items-start justify-between mb-3">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${colorClasses[color]}`}
        >
          {icon}
        </div>
      </div>
      <div className="font-black text-3xl text-slate-900 tabular-nums">{value}</div>
      <div className="text-xs text-slate-400 mt-0.5">{sub}</div>
      <div className="text-sm font-semibold text-slate-600 mt-2 group-hover:text-sky-600 transition">
        {label}
      </div>
    </Link>
  )
}
