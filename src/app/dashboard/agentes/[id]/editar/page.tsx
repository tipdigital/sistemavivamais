'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { validateCPF, validateCNPJ, maskCPF, maskCNPJ } from '@/lib/utils'
import type { CulturalAgent } from '@/types/database'

export default function EditarAgentePage() {
  const router = useRouter()
  const params = useParams()
  const supabase = createClient()

  const [loading, setLoading] = useState(false)
  const [loadingData, setLoadingData] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [docError, setDocError] = useState('')

  const [form, setForm] = useState({
    legalName: '',
    bio: '',
  })

  const [agent, setAgent] = useState<CulturalAgent | null>(null)

  useEffect(() => {
    async function load() {
      const { data: userData } = await supabase.auth.getUser()
      if (!userData.user) {
        router.push('/login')
        return
      }

      const { data, error } = await supabase
        .from('cultural_agents')
        .select('*')
        .eq('id', params.id as string)
        .eq('profile_id', userData.user.id)
        .single()

      if (error || !data) {
        router.push('/dashboard/agentes')
        return
      }

      const a = data as CulturalAgent
      setAgent(a)
      setForm({
        legalName: a.legal_name ?? '',
        bio: a.bio ?? '',
      })
      setLoadingData(false)
    }
    load()
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrorMsg('')

    if (!form.legalName.trim()) {
      setErrorMsg('O nome é obrigatório.')
      return
    }

    setLoading(true)

    const { error } = await supabase
      .from('cultural_agents')
      .update({
        legal_name: form.legalName.trim(),
        bio: form.bio.trim() || null,
      })
      .eq('id', agent!.id)

    if (error) {
      setErrorMsg(error.message)
      setLoading(false)
    } else {
      router.push('/dashboard/agentes')
      router.refresh()
    }
  }

  if (loadingData) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-slate-400 text-sm">Carregando...</div>
      </div>
    )
  }

  if (!agent) return null

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="space-y-1">
        <Link href="/dashboard/agentes" className="text-sm text-sky-600 hover:underline">
          ← Voltar para Agentes
        </Link>
        <h1 className="text-2xl font-black tracking-tight text-slate-900">Editar Agente</h1>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm font-semibold">
            {errorMsg}
          </div>
        )}

        {/* Tipo e documento — apenas informativo, não editável */}
        <div className="bg-slate-50 rounded-xl px-4 py-3 text-sm space-y-1">
          <div className="text-xs font-bold text-slate-400 uppercase">Dados imutáveis</div>
          <div className="flex gap-6">
            <div>
              <span className="text-slate-500">Tipo: </span>
              <span className="font-semibold text-slate-800">
                {agent.type === 'PF' ? 'Pessoa Física' : 'Pessoa Jurídica'}
              </span>
            </div>
            <div>
              <span className="text-slate-500">{agent.type === 'PF' ? 'CPF' : 'CNPJ'}: </span>
              <span className="font-mono font-semibold text-slate-800">{agent.document_number}</span>
            </div>
          </div>
        </div>

        {/* Nome */}
        <div className="space-y-1">
          <label className="text-sm font-semibold text-slate-700">
            {agent.type === 'PF' ? 'Nome Completo' : 'Razão Social'}
            <span className="text-red-500 ml-1">*</span>
          </label>
          <input
            type="text"
            value={form.legalName}
            onChange={(e) => setForm((prev) => ({ ...prev, legalName: e.target.value }))}
            className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm"
            required
          />
        </div>

        {/* Bio */}
        <div className="space-y-1">
          <label className="text-sm font-semibold text-slate-700">Biografia / Histórico</label>
          <textarea
            value={form.bio}
            onChange={(e) => setForm((prev) => ({ ...prev, bio: e.target.value }))}
            rows={5}
            className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm resize-none"
          />
        </div>

        <div className="flex items-center gap-3 justify-end border-t border-slate-100 pt-4">
          <Link
            href="/dashboard/agentes"
            className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50 transition"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-sky-400 text-white font-semibold text-sm shadow-sm transition"
          >
            {loading ? 'Salvando...' : 'Salvar Alterações'}
          </button>
        </div>
      </form>
    </div>
  )
}
