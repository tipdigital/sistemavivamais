import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { formatDateTime, eventStatusColor } from '@/lib/utils'
import { EVENT_STATUS_LABELS, type EventStatus } from '@/types/database'

export default async function EventosPage() {
  const supabase = createClient()

  const { data: profile } = await supabase.from('profiles').select('role').single()
  const isAdmin = profile?.role === 'admin' || profile?.role === 'gabinete'

  const { data: events, error } = await supabase
    .from('events')
    .select('*, spaces(name, address, capacity)')
    .order('start_time', { ascending: true })

  if (error) console.error('Erro ao buscar eventos:', error)

  const all = events ?? []
  const now = new Date().toISOString()

  const upcoming = all.filter((e: any) => e.start_time >= now && e.status !== 'cancelled')
  const past = all.filter((e: any) => e.start_time < now)
  const cancelled = all.filter((e: any) => e.status === 'cancelled')

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">Eventos</h1>
          <p className="text-sm text-slate-500 mt-1">
            Calendário de eventos e atividades culturais em Santos
          </p>
        </div>
        {isAdmin && (
          <Link
            href="/dashboard/eventos/novo"
            className="bg-sky-600 hover:bg-sky-700 text-white font-semibold px-4 py-2 rounded-xl transition shadow-sm text-sm"
          >
            + Novo Evento
          </Link>
        )}
      </div>

      {all.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center space-y-3 shadow-sm">
          <div className="text-5xl">📅</div>
          <div className="font-bold text-slate-700 text-lg">Nenhum evento cadastrado</div>
          <p className="text-sm text-slate-400 max-w-sm mx-auto">
            Os eventos culturais programados aparecerão aqui.
          </p>
          {isAdmin && (
            <Link
              href="/dashboard/eventos/novo"
              className="inline-block mt-2 bg-sky-600 hover:bg-sky-700 text-white font-semibold px-6 py-2.5 rounded-xl transition text-sm"
            >
              Cadastrar Evento
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Próximos */}
          {upcoming.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider">
                Próximos Eventos ({upcoming.length})
              </h2>
              <div className="space-y-3">
                {upcoming.map((e: any) => (
                  <EventRow key={e.id} event={e} isAdmin={isAdmin} />
                ))}
              </div>
            </section>
          )}

          {/* Passados */}
          {past.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider">
                Eventos Realizados ({past.length})
              </h2>
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">Evento</th>
                      <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">Espaço</th>
                      <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">Data</th>
                      <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {past.map((e: any) => (
                      <tr key={e.id} className="hover:bg-slate-50 transition">
                        <td className="px-6 py-4 font-semibold text-slate-700 text-sm">{e.title}</td>
                        <td className="px-6 py-4 text-sm text-slate-500">{e.spaces?.name ?? '—'}</td>
                        <td className="px-6 py-4 text-sm text-slate-500">
                          {formatDateTime(e.start_time)}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`text-xs font-semibold px-2 py-1 rounded-lg ${eventStatusColor[e.status as EventStatus]}`}
                          >
                            {EVENT_STATUS_LABELS[e.status as EventStatus]}
                          </span>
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

function EventRow({ event, isAdmin }: { event: any; isAdmin: boolean }) {
  const startDate = new Date(event.start_time)
  const endDate = new Date(event.end_time)
  const isToday =
    new Date().toDateString() === startDate.toDateString()

  return (
    <div
      className={`bg-white border rounded-2xl p-5 shadow-sm hover:shadow-md transition flex items-start gap-5 ${
        isToday ? 'border-sky-300 ring-1 ring-sky-200' : 'border-slate-200'
      }`}
    >
      {/* Data */}
      <div className="shrink-0 text-center bg-slate-50 rounded-xl px-4 py-3 min-w-[64px]">
        <div className="text-xs font-bold text-slate-400 uppercase">
          {startDate.toLocaleDateString('pt-BR', { month: 'short' })}
        </div>
        <div className="text-2xl font-black text-slate-800 leading-none mt-0.5">
          {startDate.getDate()}
        </div>
        <div className="text-xs text-slate-500 mt-0.5">
          {startDate.toLocaleDateString('pt-BR', { weekday: 'short' })}
        </div>
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-bold text-slate-900">{event.title}</h3>
          <span
            className={`text-xs font-semibold px-2 py-1 rounded-lg shrink-0 ${eventStatusColor[event.status as EventStatus]}`}
          >
            {EVENT_STATUS_LABELS[event.status as EventStatus]}
          </span>
        </div>

        {event.description && (
          <p className="text-sm text-slate-500 line-clamp-1">{event.description}</p>
        )}

        <div className="flex items-center gap-4 text-xs text-slate-500">
          <span>
            🕐{' '}
            {startDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} —{' '}
            {endDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
          </span>
          {event.spaces?.name && (
            <span>
              🏛️ {event.spaces.name}
            </span>
          )}
          {event.is_public !== false && (
            <span className="bg-emerald-50 text-emerald-700 font-semibold px-2 py-0.5 rounded-md">
              Público
            </span>
          )}
          {event.max_attendees && (
            <span>👤 máx. {event.max_attendees}</span>
          )}
          {isToday && (
            <span className="bg-sky-50 text-sky-700 font-bold px-2 py-0.5 rounded-md">
              Hoje!
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
