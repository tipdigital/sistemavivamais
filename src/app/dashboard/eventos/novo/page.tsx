'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import type { Space } from '@/types/database'

export default function NovoEventoPage() {
  const router = useRouter()
  const supabase = createClient()

  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [spaces, setSpaces] = useState<Space[]>([])
  const [conflictWarning, setConflictWarning] = useState('')

  const [form, setForm] = useState({
    title: '',
    description: '',
    space_id: '',
    start_time: '',
    end_time: '',
    status: 'draft' as 'draft' | 'confirmed',
    is_public: true,
    max_attendees: '',
    category: '',
  })

  function setField(key: keyof typeof form, value: string | boolean) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  useEffect(() => {
    async function load() {
      const { data: spacesData } = await supabase
        .from('spaces')
        .select('*')
        .eq('is_active', true)
        .order('name')

      setSpaces((spacesData ?? []) as Space[])
    }
    load()
  }, [])

  // Verificar conflito de agendamento ao mudar espaço/horário
  useEffect(() => {
    async function checkConflict() {
      if (!form.space_id || !form.start_time || !form.end_time) {
        setConflictWarning('')
        return
      }

      const { data, error } = await supabase
        .from('events')
        .select('id, title, start_time, end_time')
        .eq('space_id', form.space_id)
        .neq('status', 'cancelled')
        .or(
          `start_time.lt.${form.end_time},end_time.gt.${form.start_time}`
        )

      if (!error && data && data.length > 0) {
        const conflict = data[0] as any
        setConflictWarning(
          `⚠️ Conflito de agenda: "${conflict.title}" está agendado neste espaço no mesmo período.`
        )
      } else {
        setConflictWarning('')
      }
    }

    const timer = setTimeout(checkConflict, 500)
    return () => clearTimeout(timer)
  }, [form.space_id, form.start_time, form.end_time])

  async function handleSubmit(e: React.FormEvent, status: 'draft' | 'confirmed') {
    e.preventDefault()
    setErrorMsg('')

    if (!form.title.trim()) {
      setErrorMsg('O título é obrigatório.')
      return
    }
    if (!form.space_id) {
      setErrorMsg('Selecione um espaço.')
      return
    }
    if (!form.start_time || !form.end_time) {
      setErrorMsg('Os horários são obrigatórios.')
      return
    }
    if (new Date(form.end_time) <= new Date(form.start_time)) {
      setErrorMsg('O horário de término deve ser posterior ao início.')
      return
    }
    if (conflictWarning) {
      if (!confirm('Há um conflito de agendamento neste espaço. Deseja continuar mesmo assim?')) {
        return
      }
    }

    setLoading(true)

    const { data: userData } = await supabase.auth.getUser()

    const { error } = await supabase.from('events').insert({
      title: form.title.trim(),
      description: form.description.trim() || null,
      space_id: form.space_id,
      start_time: form.start_time,
      end_time: form.end_time,
      status,
      is_public: form.is_public,
      max_attendees: form.max_attendees ? parseInt(form.max_attendees) : null,
      category: form.category.trim() || null,
      organizer_id: userData.user?.id,
    })

    if (error) {
      setErrorMsg(error.message)
      setLoading(false)
    } else {
      router.push('/dashboard/eventos')
      router.refresh()
    }
  }

  const selectedSpace = spaces.find((s) => s.id === form.space_id)

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="space-y-1">
        <Link href="/dashboard/eventos" className="text-sm text-sky-600 hover:underline">
          ← Voltar para Eventos
        </Link>
        <h1 className="text-2xl font-black tracking-tight text-slate-900">Novo Evento</h1>
        <p className="text-sm text-slate-500">
          Agende um evento cultural em um dos espaços cadastrados.
        </p>
      </div>

      <form className="space-y-5">
        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm font-semibold">
            {errorMsg}
          </div>
        )}

        {/* Dados principais */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-800">Dados do Evento</h2>

          <div className="space-y-1">
            <label className="text-sm font-semibold text-slate-700">
              Título <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="Nome do evento ou atividade cultural"
              value={form.title}
              onChange={(e) => setField('title', e.target.value)}
              className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-sm font-semibold text-slate-700">Descrição</label>
            <textarea
              placeholder="Descreva o evento, atrações e informações relevantes..."
              value={form.description}
              onChange={(e) => setField('description', e.target.value)}
              rows={3}
              className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Categoria</label>
              <select
                value={form.category}
                onChange={(e) => setField('category', e.target.value)}
                className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm bg-white"
              >
                <option value="">— Selecionar —</option>
                <option value="musica">Música</option>
                <option value="teatro">Teatro</option>
                <option value="danca">Dança</option>
                <option value="artes_visuais">Artes Visuais</option>
                <option value="literatura">Literatura</option>
                <option value="cinema">Cinema</option>
                <option value="exposicao">Exposição</option>
                <option value="workshop">Workshop / Oficina</option>
                <option value="festival">Festival</option>
                <option value="outro">Outro</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">
                Capacidade máxima
              </label>
              <input
                type="number"
                min="1"
                placeholder={
                  selectedSpace?.capacity
                    ? `Máx. espaço: ${selectedSpace.capacity}`
                    : 'Opcional'
                }
                value={form.max_attendees}
                onChange={(e) => setField('max_attendees', e.target.value)}
                className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm font-mono"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="is_public"
              checked={form.is_public}
              onChange={(e) => setField('is_public', e.target.checked)}
              className="w-4 h-4 text-sky-600 rounded border-slate-300 focus:ring-sky-500"
            />
            <label htmlFor="is_public" className="text-sm font-semibold text-slate-700 cursor-pointer">
              Evento público (visível para todos)
            </label>
          </div>
        </div>

        {/* Espaço */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-800">Local</h2>

          <div className="space-y-1">
            <label className="text-sm font-semibold text-slate-700">
              Espaço Cultural <span className="text-red-500">*</span>
            </label>
            <select
              value={form.space_id}
              onChange={(e) => setField('space_id', e.target.value)}
              className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm bg-white"
              required
            >
              <option value="">— Selecione o espaço —</option>
              {spaces.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                  {s.capacity ? ` (cap. ${s.capacity})` : ''}
                </option>
              ))}
            </select>
          </div>

          {selectedSpace && (
            <div className="bg-slate-50 rounded-xl px-4 py-3 text-sm text-slate-600 space-y-1">
              <div className="font-semibold text-slate-800">{selectedSpace.name}</div>
              {selectedSpace.address && (
                <div>📍 {selectedSpace.address}</div>
              )}
              {selectedSpace.capacity && (
                <div>👥 Capacidade: {selectedSpace.capacity} pessoas</div>
              )}
            </div>
          )}
        </div>

        {/* Horários */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-800">Agendamento</h2>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">
                Início <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                value={form.start_time}
                onChange={(e) => setField('start_time', e.target.value)}
                className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">
                Término <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                value={form.end_time}
                onChange={(e) => setField('end_time', e.target.value)}
                className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm"
                required
              />
            </div>
          </div>

          {/* Alerta de conflito */}
          {conflictWarning && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-800 font-medium">
              {conflictWarning}
            </div>
          )}
        </div>

        {/* Ações */}
        <div className="flex items-center gap-3 justify-end">
          <button
            type="button"
            onClick={(e) => handleSubmit(e, 'draft')}
            disabled={loading}
            className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50 transition disabled:opacity-50"
          >
            Salvar Rascunho
          </button>
          <button
            type="button"
            onClick={(e) => handleSubmit(e, 'confirmed')}
            disabled={loading}
            className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm shadow-sm transition disabled:opacity-50"
          >
            {loading ? 'Salvando...' : 'Confirmar Evento'}
          </button>
        </div>
      </form>
    </div>
  )
}
