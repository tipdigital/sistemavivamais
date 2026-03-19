'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { NOTICE_TYPE_LABELS } from '@/types/database'
import type { NoticeType } from '@/types/database'

const noticeTypes = Object.entries(NOTICE_TYPE_LABELS) as [NoticeType, string][]

export default function NovoEditalPage() {
  const router = useRouter()
  const supabase = createClient()

  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const [form, setForm] = useState({
    notice_number: '',
    notice_type: 'chamamento_publico' as NoticeType,
    title: '',
    description: '',
    budget: '',
    max_budget_per_proposal: '',
    total_slots: '',
    registration_start: '',
    registration_end: '',
    result_date: '',
    target_audience: '',
    criteria: '',
  })

  function setField(key: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(e: React.FormEvent, asDraft: boolean) {
    e.preventDefault()
    setLoading(true)
    setErrorMsg('')

    // Validações
    if (!form.title.trim()) {
      setErrorMsg('O título é obrigatório.')
      setLoading(false)
      return
    }
    if (!form.registration_start || !form.registration_end) {
      setErrorMsg('As datas de inscrição são obrigatórias.')
      setLoading(false)
      return
    }
    if (new Date(form.registration_end) <= new Date(form.registration_start)) {
      setErrorMsg('A data de encerramento deve ser posterior à data de abertura.')
      setLoading(false)
      return
    }
    if (form.result_date && new Date(form.result_date) <= new Date(form.registration_end)) {
      setErrorMsg('A data de resultado deve ser posterior ao encerramento das inscrições.')
      setLoading(false)
      return
    }

    const { data: userData } = await supabase.auth.getUser()

    const payload = {
      notice_number: form.notice_number.trim() || null,
      notice_type: form.notice_type,
      title: form.title.trim(),
      description: form.description.trim() || null,
      budget: form.budget ? parseFloat(form.budget) : null,
      max_budget_per_proposal: form.max_budget_per_proposal
        ? parseFloat(form.max_budget_per_proposal)
        : null,
      total_slots: form.total_slots ? parseInt(form.total_slots) : null,
      registration_start: form.registration_start,
      registration_end: form.registration_end,
      result_date: form.result_date || null,
      target_audience: form.target_audience.trim() || null,
      criteria: form.criteria.trim() || null,
      status: asDraft ? 'draft' : 'open',
      created_by: userData.user?.id,
    }

    const { error } = await supabase.from('notices').insert(payload)

    if (error) {
      setErrorMsg(error.message)
      setLoading(false)
    } else {
      router.push('/dashboard/editais')
      router.refresh()
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="space-y-1">
        <Link href="/dashboard/editais" className="text-sm text-sky-600 hover:underline">
          ← Voltar para Editais
        </Link>
        <h1 className="text-2xl font-black tracking-tight text-slate-900">Novo Edital</h1>
        <p className="text-sm text-slate-500">
          Preencha as informações do chamamento público ou edital de fomento.
        </p>
      </div>

      <form className="space-y-6">
        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm font-semibold">
            {errorMsg}
          </div>
        )}

        {/* Seção: Identificação */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-800 text-base">Identificação</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">
                Número do Edital <span className="text-slate-400 font-normal">(opcional)</span>
              </label>
              <input
                type="text"
                placeholder="Ex: Edital 001/2026"
                value={form.notice_number}
                onChange={(e) => setField('notice_number', e.target.value)}
                className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Tipo de Edital</label>
              <select
                value={form.notice_type}
                onChange={(e) => setField('notice_type', e.target.value as NoticeType)}
                className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm bg-white"
              >
                {noticeTypes.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-sm font-semibold text-slate-700">
              Título do Edital <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="Ex: Chamamento Público para Projetos de Música 2026"
              value={form.title}
              onChange={(e) => setField('title', e.target.value)}
              className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-sm font-semibold text-slate-700">Descrição / Objeto</label>
            <textarea
              placeholder="Descreva o objeto do edital, objetivos e informações gerais..."
              value={form.description}
              onChange={(e) => setField('description', e.target.value)}
              rows={4}
              className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm resize-none"
            />
          </div>

          <div className="space-y-1">
            <label className="text-sm font-semibold text-slate-700">Público-alvo</label>
            <input
              type="text"
              placeholder="Ex: Artistas, grupos e coletivos culturais de Santos"
              value={form.target_audience}
              onChange={(e) => setField('target_audience', e.target.value)}
              className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm"
            />
          </div>
        </section>

        {/* Seção: Recursos */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-800 text-base">Recursos e Vagas</h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Orçamento Total (R$)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0,00"
                value={form.budget}
                onChange={(e) => setField('budget', e.target.value)}
                className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Teto por Proposta (R$)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0,00"
                value={form.max_budget_per_proposal}
                onChange={(e) => setField('max_budget_per_proposal', e.target.value)}
                className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Número de Vagas</label>
              <input
                type="number"
                min="1"
                placeholder="Ex: 10"
                value={form.total_slots}
                onChange={(e) => setField('total_slots', e.target.value)}
                className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm font-mono"
              />
            </div>
          </div>
        </section>

        {/* Seção: Prazos */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-800 text-base">Prazos</h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">
                Abertura das Inscrições <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                value={form.registration_start}
                onChange={(e) => setField('registration_start', e.target.value)}
                className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">
                Encerramento das Inscrições <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                value={form.registration_end}
                onChange={(e) => setField('registration_end', e.target.value)}
                className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">
                Data de Resultado{' '}
                <span className="text-slate-400 font-normal">(opcional)</span>
              </label>
              <input
                type="datetime-local"
                value={form.result_date}
                onChange={(e) => setField('result_date', e.target.value)}
                className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm"
              />
            </div>
          </div>
        </section>

        {/* Seção: Critérios */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-800 text-base">Critérios de Avaliação</h2>
          <textarea
            placeholder="Descreva os critérios e pontuação para avaliação das propostas..."
            value={form.criteria}
            onChange={(e) => setField('criteria', e.target.value)}
            rows={5}
            className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm resize-none"
          />
        </section>

        {/* Ações */}
        <div className="flex items-center gap-3 justify-end">
          <button
            type="button"
            onClick={(e) => handleSubmit(e, true)}
            disabled={loading}
            className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50 transition disabled:opacity-50"
          >
            Salvar como Rascunho
          </button>
          <button
            type="button"
            onClick={(e) => handleSubmit(e, false)}
            disabled={loading}
            className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm shadow-sm transition disabled:opacity-50"
          >
            {loading ? 'Publicando...' : 'Publicar Edital'}
          </button>
        </div>
      </form>
    </div>
  )
}
