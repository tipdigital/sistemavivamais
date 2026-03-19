import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import {
  formatCurrency,
  formatDate,
  noticeStatusColor,
  isNoticeInRegistrationPeriod,
  daysUntil,
} from '@/lib/utils'
import {
  NOTICE_STATUS_LABELS,
  NOTICE_TYPE_LABELS,
  type Notice,
} from '@/types/database'

export default async function EditaisPage() {
  const supabase = createClient()

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .single()

  const isAdmin = profile?.role === 'admin' || profile?.role === 'gabinete'

  const { data: editais, error } = await supabase
    .from('notices')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) console.error('Erro ao buscar editais:', error)

  const notices = (editais ?? []) as Notice[]

  // Separar por status para visão contextual
  const abertos = notices.filter((n) => n.status === 'open')
  const rascunhos = notices.filter((n) => n.status === 'draft')
  const encerrados = notices.filter((n) => n.status === 'closed' || n.status === 'finished')

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">Editais</h1>
          <p className="text-sm text-slate-500 mt-1">
            Chamamentos públicos, editais de fomento e prêmios culturais
          </p>
        </div>
        {isAdmin && (
          <Link
            href="/dashboard/editais/novo"
            className="bg-sky-600 hover:bg-sky-700 text-white font-semibold px-4 py-2 rounded-xl transition shadow-sm text-sm"
          >
            + Novo Edital
          </Link>
        )}
      </div>

      {/* Alerta de editais abertos com prazo próximo */}
      {abertos.some((n) => {
        const days = daysUntil(n.registration_end)
        return days >= 0 && days <= 7
      }) && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-3 text-sm text-amber-800 font-medium flex items-center gap-2">
          ⚠️ Há editais com inscrições encerrando em menos de 7 dias.
        </div>
      )}

      {notices.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center space-y-3 shadow-sm">
          <div className="text-5xl">📄</div>
          <div className="font-bold text-slate-700 text-lg">Nenhum edital cadastrado</div>
          <p className="text-sm text-slate-400 max-w-sm mx-auto">
            Os editais e chamamentos públicos aparecerão aqui após serem cadastrados.
          </p>
          {isAdmin && (
            <Link
              href="/dashboard/editais/novo"
              className="inline-block mt-2 bg-sky-600 hover:bg-sky-700 text-white font-semibold px-6 py-2.5 rounded-xl transition text-sm"
            >
              Criar primeiro edital
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Editais abertos */}
          {abertos.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider">
                Inscrições Abertas ({abertos.length})
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {abertos.map((notice) => (
                  <NoticeCard key={notice.id} notice={notice} isAdmin={isAdmin} />
                ))}
              </div>
            </section>
          )}

          {/* Rascunhos (somente admin) */}
          {isAdmin && rascunhos.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider">
                Rascunhos ({rascunhos.length})
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {rascunhos.map((notice) => (
                  <NoticeCard key={notice.id} notice={notice} isAdmin={isAdmin} />
                ))}
              </div>
            </section>
          )}

          {/* Encerrados */}
          {encerrados.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider">
                Encerrados / Finalizados ({encerrados.length})
              </h2>
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">Edital</th>
                      <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">Tipo</th>
                      <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">Orçamento</th>
                      <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">Encerramento</th>
                      <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">Status</th>
                      <th className="px-6 py-3"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {encerrados.map((notice) => (
                      <tr key={notice.id} className="hover:bg-slate-50 transition">
                        <td className="px-6 py-4">
                          <div className="font-semibold text-slate-800 text-sm">{notice.title}</div>
                          {notice.notice_number && (
                            <div className="text-xs text-slate-400 font-mono">{notice.notice_number}</div>
                          )}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600">
                          {NOTICE_TYPE_LABELS[notice.notice_type] ?? notice.notice_type}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600 font-mono">
                          {formatCurrency(notice.budget)}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600">
                          {formatDate(notice.registration_end)}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`text-xs font-semibold px-2 py-1 rounded-lg ${noticeStatusColor[notice.status]}`}
                          >
                            {NOTICE_STATUS_LABELS[notice.status]}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Link
                            href={`/dashboard/editais/${notice.id}`}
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
          )}
        </div>
      )}
    </div>
  )
}

function NoticeCard({ notice, isAdmin }: { notice: Notice; isAdmin: boolean }) {
  const inPeriod = isNoticeInRegistrationPeriod(notice)
  const daysLeft = daysUntil(notice.registration_end)
  const isUrgent = daysLeft >= 0 && daysLeft <= 7

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              {NOTICE_TYPE_LABELS[notice.notice_type] ?? notice.notice_type}
            </span>
            {notice.notice_number && (
              <span className="text-xs font-mono text-slate-400">{notice.notice_number}</span>
            )}
          </div>
          <h3 className="font-bold text-slate-900 leading-snug">{notice.title}</h3>
        </div>
        <span
          className={`text-xs font-semibold px-2 py-1 rounded-lg shrink-0 ${noticeStatusColor[notice.status]}`}
        >
          {NOTICE_STATUS_LABELS[notice.status]}
        </span>
      </div>

      {notice.description && (
        <p className="text-sm text-slate-500 line-clamp-2">{notice.description}</p>
      )}

      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <div className="text-xs text-slate-400 font-medium">Orçamento Total</div>
          <div className="font-bold text-slate-800">{formatCurrency(notice.budget)}</div>
        </div>
        {notice.total_slots && (
          <div>
            <div className="text-xs text-slate-400 font-medium">Vagas</div>
            <div className="font-bold text-slate-800">{notice.total_slots}</div>
          </div>
        )}
      </div>

      <div className="border-t border-slate-100 pt-3 flex items-center justify-between">
        <div className="text-xs text-slate-500 space-y-0.5">
          <div>
            Inscrições:{' '}
            <span className="font-semibold">
              {formatDate(notice.registration_start)} — {formatDate(notice.registration_end)}
            </span>
          </div>
          {inPeriod && (
            <div
              className={`font-semibold ${isUrgent ? 'text-red-600' : 'text-emerald-600'}`}
            >
              {daysLeft === 0 ? 'Encerra hoje!' : `${daysLeft} dia(s) restante(s)`}
            </div>
          )}
        </div>
        <Link
          href={`/dashboard/editais/${notice.id}`}
          className="text-sm text-sky-600 hover:underline font-semibold shrink-0"
        >
          Ver detalhes →
        </Link>
      </div>
    </div>
  )
}
