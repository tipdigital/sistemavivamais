'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { formatCurrency, isNoticeInRegistrationPeriod } from '@/lib/utils'
import type { Notice, CulturalAgent } from '@/types/database'

export default function NovoProjetoPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const preselectedNoticeId = searchParams.get('notice_id')

  const supabase = createClient()

  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [notices, setNotices] = useState<Notice[]>([])
  const [agents, setAgents] = useState<CulturalAgent[]>([])

  const [form, setForm] = useState({
    notice_id: preselectedNoticeId ?? '',
    agent_id: '',
    title: '',
    description: '',
    budget_requested: '',
    execution_months: '',
  })

  const selectedNotice = notices.find((n) => n.id === form.notice_id)
  const budgetExceedsLimit =
    selectedNotice?.max_budget_per_proposal &&
    form.budget_requested &&
    parseFloat(form.budget_requested) > selectedNotice.max_budget_per_proposal

  function setField(key: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  useEffect(() => {
    async function load() {
      const { data: userData } = await supabase.auth.getUser()
      if (!userData.user) {
        router.push('/login')
        return
      }

      // Buscar editais abertos e dentro do prazo
      const { data: noticesData } = await supabase
        .from('notices')
        .select('*')
        .eq('status', 'open')
        .lte('registration_start', new Date().toISOString())
        .gte('registration_end', new Date().toISOString())
        .order('registration_end', { ascending: true })

      setNotices((noticesData ?? []) as Notice[])

      // Buscar agentes do usuário
      const { data: agentsData } = await supabase
        .from('cultural_agents')
        .select('*')
        .eq('profile_id', userData.user.id)

      setAgents((agentsData ?? []) as CulturalAgent[])
    }
    load()
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrorMsg('')

    if (!form.notice_id) {
      setErrorMsg('Selecione um edital.')
      return
    }
    if (!form.agent_id) {
      setErrorMsg('Selecione um agente cultural.')
      return
    }
    if (!form.title.trim()) {
      setErrorMsg('O título do projeto é obrigatório.')
      return
    }
    if (!form.description.trim()) {
      setErrorMsg('A descrição do projeto é obrigatória.')
      return
    }
    if (budgetExceedsLimit) {
      setErrorMsg(
        `O valor solicitado excede o teto por proposta de ${formatCurrency(selectedNotice?.max_budget_per_proposal)}.`
      )
      return
    }

    setLoading(true)

    const { error } = await supabase.from('proposals').insert({
      notice_id: form.notice_id,
      agent_id: form.agent_id,
      title: form.title.trim(),
      description: form.description.trim(),
      budget_requested: form.budget_requested ? parseFloat(form.budget_requested) : null,
      execution_months: form.execution_months ? parseInt(form.execution_months) : null,
      status: 'submitted',
      submitted_at: new Date().toISOString(),
    })

    if (error) {
      setErrorMsg(error.message)
      setLoading(false)
    } else {
      router.push('/dashboard/projetos')
      router.refresh()
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="space-y-1">
        <Link href="/dashboard/projetos" className="text-sm text-sky-600 hover:underline">
          ← Voltar para Projetos
        </Link>
        <h1 className="text-2xl font-black tracking-tight text-slate-900">
          Inscrever Projeto
        </h1>
        <p className="text-sm text-slate-500">
          Submeta um projeto em um edital ou chamamento público aberto.
        </p>
      </div>

      {agents.length === 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-4 text-sm text-amber-800 space-y-2">
          <div className="font-bold">Você não possui agente cultural cadastrado</div>
          <p>
            Para inscrever projetos, você precisa primeiro cadastrar um agente cultural.{' '}
            <Link
              href="/dashboard/agentes/novo"
              className="underline font-semibold hover:text-amber-900"
            >
              Cadastrar agente
            </Link>
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm font-semibold">
            {errorMsg}
          </div>
        )}

        {/* Seleção de Edital */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-800">Edital</h2>

          {notices.length === 0 ? (
            <div className="bg-slate-50 rounded-xl px-4 py-3 text-sm text-slate-500">
              Nenhum edital com inscrições abertas no momento.{' '}
              <Link href="/dashboard/editais" className="text-sky-600 hover:underline font-semibold">
                Ver editais
              </Link>
            </div>
          ) : (
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">
                Selecionar Edital <span className="text-red-500">*</span>
              </label>
              <select
                value={form.notice_id}
                onChange={(e) => setField('notice_id', e.target.value)}
                className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm bg-white"
                required
              >
                <option value="">— Selecione um edital —</option>
                {notices.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.title}
                    {n.notice_number ? ` (${n.notice_number})` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Info do edital selecionado */}
          {selectedNotice && (
            <div className="bg-sky-50 border border-sky-100 rounded-xl px-4 py-3 text-sm space-y-1">
              <div className="font-semibold text-sky-800">{selectedNotice.title}</div>
              <div className="text-sky-700 flex flex-wrap gap-x-4 gap-y-1">
                {selectedNotice.budget && (
                  <span>Orçamento total: {formatCurrency(selectedNotice.budget)}</span>
                )}
                {selectedNotice.max_budget_per_proposal && (
                  <span className="font-semibold">
                    Teto por proposta: {formatCurrency(selectedNotice.max_budget_per_proposal)}
                  </span>
                )}
                {selectedNotice.total_slots && (
                  <span>{selectedNotice.total_slots} vagas</span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Agente */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-800">Agente Cultural Proponente</h2>
          <div className="space-y-1">
            <label className="text-sm font-semibold text-slate-700">
              Agente <span className="text-red-500">*</span>
            </label>
            <select
              value={form.agent_id}
              onChange={(e) => setField('agent_id', e.target.value)}
              className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm bg-white"
              disabled={agents.length === 0}
              required
            >
              <option value="">— Selecione um agente —</option>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.legal_name ?? a.document_number} ({a.type})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Dados do Projeto */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-800">Dados do Projeto</h2>

          <div className="space-y-1">
            <label className="text-sm font-semibold text-slate-700">
              Título do Projeto <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="Nome completo do projeto ou proposta"
              value={form.title}
              onChange={(e) => setField('title', e.target.value)}
              className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-sm font-semibold text-slate-700">
              Descrição / Justificativa <span className="text-red-500">*</span>
            </label>
            <textarea
              placeholder="Descreva o projeto, seus objetivos, público-alvo e justificativa cultural..."
              value={form.description}
              onChange={(e) => setField('description', e.target.value)}
              rows={6}
              className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm resize-none"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Valor Solicitado (R$)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0,00"
                value={form.budget_requested}
                onChange={(e) => setField('budget_requested', e.target.value)}
                className={`w-full border focus:ring-1 px-4 py-2.5 rounded-xl transition outline-none text-sm font-mono ${
                  budgetExceedsLimit
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-500'
                    : 'border-slate-200 focus:border-sky-600 focus:ring-sky-600'
                }`}
              />
              {budgetExceedsLimit && (
                <p className="text-xs text-red-600 font-semibold">
                  Excede o teto de {formatCurrency(selectedNotice?.max_budget_per_proposal)}
                </p>
              )}
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">
                Período de Execução (meses)
              </label>
              <input
                type="number"
                min="1"
                max="60"
                placeholder="Ex: 12"
                value={form.execution_months}
                onChange={(e) => setField('execution_months', e.target.value)}
                className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm font-mono"
              />
            </div>
          </div>
        </div>

        {/* Aviso legal */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl px-5 py-4 text-xs text-slate-500 leading-relaxed">
          Ao submeter este projeto, o proponente declara que as informações são verdadeiras e
          que está ciente das condições do edital. A inscrição poderá ser cancelada em caso de
          irregularidades na documentação.
        </div>

        {/* Ações */}
        <div className="flex items-center gap-3 justify-end">
          <Link
            href="/dashboard/projetos"
            className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50 transition"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={loading || agents.length === 0 || notices.length === 0}
            className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm shadow-sm transition disabled:opacity-50"
          >
            {loading ? 'Submetendo...' : 'Submeter Projeto'}
          </button>
        </div>
      </form>
    </div>
  )
}
