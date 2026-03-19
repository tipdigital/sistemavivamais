import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import type { CulturalAgent } from '@/types/database'

export default async function AgentesPage() {
  const supabase = createClient()

  const { data: profile } = await supabase.from('profiles').select('role').single()
  const isAdmin = profile?.role === 'admin' || profile?.role === 'gabinete'

  const { data: agentes, error } = await supabase
    .from('cultural_agents')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) console.error('Erro ao buscar agentes:', error)

  const list = (agentes ?? []) as CulturalAgent[]
  const verificados = list.filter((a) => a.verified)
  const pendentes = list.filter((a) => !a.verified)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">
            Agentes Culturais
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Pessoas físicas e jurídicas cadastradas como agentes culturais
          </p>
        </div>
        <Link
          href="/dashboard/agentes/novo"
          className="bg-sky-600 hover:bg-sky-700 text-white font-semibold px-4 py-2 rounded-xl transition shadow-sm text-sm"
        >
          + Novo Agente
        </Link>
      </div>

      {/* Resumo */}
      {list.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-sm">
            <div className="text-2xl font-black text-slate-900">{list.length}</div>
            <div className="text-xs text-slate-500 font-semibold mt-0.5">Total Cadastrado</div>
          </div>
          <div className="bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3">
            <div className="text-2xl font-black text-emerald-700">{verificados.length}</div>
            <div className="text-xs text-emerald-600 font-semibold mt-0.5">Verificados</div>
          </div>
          <div className="bg-amber-50 border border-amber-100 rounded-xl px-4 py-3">
            <div className="text-2xl font-black text-amber-700">{pendentes.length}</div>
            <div className="text-xs text-amber-600 font-semibold mt-0.5">Aguardando Verificação</div>
          </div>
        </div>
      )}

      {/* Tabela */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {list.length === 0 ? (
          <div className="p-16 text-center space-y-3">
            <div className="text-5xl">👥</div>
            <div className="font-bold text-slate-700 text-lg">Nenhum agente cadastrado</div>
            <p className="text-sm text-slate-400 max-w-sm mx-auto">
              Cadastre agentes culturais para habilitar inscrições em editais.
            </p>
            <Link
              href="/dashboard/agentes/novo"
              className="inline-block mt-2 bg-sky-600 hover:bg-sky-700 text-white font-semibold px-6 py-2.5 rounded-xl transition text-sm"
            >
              Cadastrar Agente
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">Nome / Razão Social</th>
                  <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">Tipo</th>
                  <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">CPF / CNPJ</th>
                  <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">Verificação</th>
                  <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">Projetos</th>
                  <th className="px-6 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((agente) => (
                  <tr key={agente.id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-800">
                        {agente.legal_name ?? 'Nome não informado'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`text-xs font-bold px-2 py-1 rounded-md ${
                          agente.type === 'PF'
                            ? 'bg-sky-50 text-sky-700'
                            : 'bg-violet-50 text-violet-700'
                        }`}
                      >
                        {agente.type === 'PF' ? 'Pessoa Física' : 'Pessoa Jurídica'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 font-mono">
                      {agente.document_number}
                    </td>
                    <td className="px-6 py-4">
                      {agente.verified ? (
                        <span className="bg-emerald-50 text-emerald-700 px-2 py-1 rounded-md text-xs font-semibold">
                          ✓ Verificado
                        </span>
                      ) : (
                        <span className="bg-amber-50 text-amber-700 px-2 py-1 rounded-md text-xs font-semibold">
                          Aguardando
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500">—</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <Link
                          href={`/dashboard/agentes/${agente.id}/editar`}
                          className="text-xs text-slate-500 hover:text-sky-600 font-semibold transition"
                        >
                          Editar
                        </Link>
                        {isAdmin && !agente.verified && (
                          <Link
                            href={`/dashboard/agentes/${agente.id}/verificar`}
                            className="text-xs text-emerald-600 hover:underline font-semibold"
                          >
                            Verificar
                          </Link>
                        )}
                      </div>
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
