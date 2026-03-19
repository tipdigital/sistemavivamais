import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import type { Space } from '@/types/database'
import { SPACE_TYPE_OPTIONS } from '@/types/database'

export default async function EspacosPage() {
  const supabase = createClient()

  const { data: profile } = await supabase.from('profiles').select('role').single()
  const isAdmin = profile?.role === 'admin' || profile?.role === 'gabinete'

  const { data: espacos, error } = await supabase
    .from('spaces')
    .select('*')
    .order('name', { ascending: true })

  if (error) console.error('Erro ao buscar espaços:', error)

  const list = (espacos ?? []) as Space[]
  const ativos = list.filter((s) => s.is_active)
  const inativos = list.filter((s) => !s.is_active)

  function typeLabel(type: string) {
    return SPACE_TYPE_OPTIONS.find((o) => o.value === type)?.label ?? type
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">
            Espaços Culturais
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Teatros, museus, galerias e espaços gerenciados pela SECULT Santos
          </p>
        </div>
        {isAdmin && (
          <Link
            href="/dashboard/espacos/novo"
            className="bg-sky-600 hover:bg-sky-700 text-white font-semibold px-4 py-2 rounded-xl transition shadow-sm text-sm"
          >
            + Novo Espaço
          </Link>
        )}
      </div>

      {list.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center space-y-3 shadow-sm">
          <div className="text-5xl">🏛️</div>
          <div className="font-bold text-slate-700 text-lg">Nenhum espaço cadastrado</div>
          <p className="text-sm text-slate-400 max-w-sm mx-auto">
            Cadastre os espaços culturais para habilitar agendamento de eventos.
          </p>
          {isAdmin && (
            <Link
              href="/dashboard/espacos/novo"
              className="inline-block mt-2 bg-sky-600 hover:bg-sky-700 text-white font-semibold px-6 py-2.5 rounded-xl transition text-sm"
            >
              Cadastrar Espaço
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Ativos */}
          <section className="space-y-3">
            <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider">
              Ativos ({ativos.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {ativos.map((espaco) => (
                <SpaceCard key={espaco.id} space={espaco} isAdmin={isAdmin} typeLabel={typeLabel} />
              ))}
            </div>
          </section>

          {/* Inativos */}
          {inativos.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider">
                Inativos ({inativos.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {inativos.map((espaco) => (
                  <SpaceCard key={espaco.id} space={espaco} isAdmin={isAdmin} typeLabel={typeLabel} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}

function SpaceCard({
  space,
  isAdmin,
  typeLabel,
}: {
  space: Space
  isAdmin: boolean
  typeLabel: (t: string) => string
}) {
  return (
    <div
      className={`bg-white border rounded-2xl p-5 shadow-sm hover:shadow-md transition space-y-4 ${
        space.is_active ? 'border-slate-200' : 'border-slate-100 opacity-60'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            {typeLabel(space.type)}
          </div>
          <h3 className="font-bold text-slate-900 leading-snug">{space.name}</h3>
        </div>
        <span
          className={`text-xs font-bold px-2 py-1 rounded-md shrink-0 ${
            space.is_active
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-slate-100 text-slate-500'
          }`}
        >
          {space.is_active ? 'Ativo' : 'Inativo'}
        </span>
      </div>

      {space.description && (
        <p className="text-sm text-slate-500 line-clamp-2">{space.description}</p>
      )}

      <div className="space-y-1 text-xs text-slate-500">
        {space.address && <div>📍 {space.address}</div>}
        {space.capacity && <div>👥 Capacidade: <strong>{space.capacity}</strong> pessoas</div>}
        {space.responsible_name && <div>👤 Responsável: {space.responsible_name}</div>}
        {space.accessibility && (
          <div className="text-emerald-600 font-semibold">♿ Acessível</div>
        )}
      </div>

      {space.amenities && space.amenities.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {space.amenities.map((a) => (
            <span key={a} className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
              {a}
            </span>
          ))}
        </div>
      )}

      {isAdmin && (
        <div className="border-t border-slate-100 pt-3 flex items-center gap-3">
          <Link
            href={`/dashboard/espacos/${space.id}/editar`}
            className="text-xs text-sky-600 hover:underline font-semibold"
          >
            Editar
          </Link>
          <Link
            href={`/dashboard/espacos/${space.id}/toggle`}
            className={`text-xs font-semibold hover:underline ${
              space.is_active ? 'text-red-500' : 'text-emerald-600'
            }`}
          >
            {space.is_active ? 'Desativar' : 'Reativar'}
          </Link>
        </div>
      )}
    </div>
  )
}
