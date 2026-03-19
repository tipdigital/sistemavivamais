'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { validateCPF, validateCNPJ, maskCPF, maskCNPJ } from '@/lib/utils'

export default function NovoAgentePage() {
  const router = useRouter()
  const supabase = createClient()

  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [profileId, setProfileId] = useState<string | null>(null)
  const [docError, setDocError] = useState('')

  const [form, setForm] = useState({
    type: 'PF' as 'PF' | 'PJ',
    legalName: '',
    documentNumber: '',
    bio: '',
  })

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user) {
        setProfileId(data.user.id)
      } else {
        router.push('/login')
      }
    })
  }, [])

  function handleDocumentChange(raw: string) {
    const masked = form.type === 'PF' ? maskCPF(raw) : maskCNPJ(raw)
    setForm((prev) => ({ ...prev, documentNumber: masked }))
    setDocError('')
  }

  function validateDocument(): boolean {
    const clean = form.documentNumber.replace(/\D/g, '')
    if (form.type === 'PF') {
      if (!validateCPF(clean)) {
        setDocError('CPF inválido. Verifique o número informado.')
        return false
      }
    } else {
      if (!validateCNPJ(clean)) {
        setDocError('CNPJ inválido. Verifique o número informado.')
        return false
      }
    }
    return true
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrorMsg('')

    if (!form.legalName.trim()) {
      setErrorMsg('O nome é obrigatório.')
      return
    }
    if (!validateDocument()) return
    if (!profileId) {
      setErrorMsg('Usuário não autenticado.')
      return
    }

    setLoading(true)

    // Verificar duplicata de documento
    const { data: existing } = await supabase
      .from('cultural_agents')
      .select('id')
      .eq('document_number', form.documentNumber.replace(/\D/g, ''))
      .maybeSingle()

    if (existing) {
      setErrorMsg('Já existe um agente cadastrado com este CPF/CNPJ.')
      setLoading(false)
      return
    }

    const { error } = await supabase.from('cultural_agents').insert({
      profile_id: profileId,
      type: form.type,
      document_number: form.documentNumber.replace(/\D/g, ''), // armazenar limpo
      legal_name: form.legalName.trim(),
      bio: form.bio.trim() || null,
    })

    if (error) {
      setErrorMsg(error.message)
      setLoading(false)
    } else {
      router.push('/dashboard/agentes')
      router.refresh()
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="space-y-1">
        <Link href="/dashboard/agentes" className="text-sm text-sky-600 hover:underline">
          ← Voltar para Agentes
        </Link>
        <h1 className="text-2xl font-black tracking-tight text-slate-900">
          Cadastrar Agente Cultural
        </h1>
        <p className="text-sm text-slate-500">
          Cadastre uma pessoa física ou jurídica como agente cultural para participar de editais.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm font-semibold">
            {errorMsg}
          </div>
        )}

        {/* Tipo */}
        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-700">Tipo de Agente</label>
          <div className="flex gap-3">
            {(['PF', 'PJ'] as const).map((t) => (
              <label
                key={t}
                className={`flex items-center space-x-3 border px-4 py-3 rounded-xl cursor-pointer transition flex-1 ${
                  form.type === t
                    ? 'border-sky-500 bg-sky-50 text-sky-700'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="type"
                  value={t}
                  checked={form.type === t}
                  onChange={() => {
                    setForm((prev) => ({ ...prev, type: t, documentNumber: '' }))
                    setDocError('')
                  }}
                  className="text-sky-600"
                />
                <div>
                  <div className="font-bold text-sm">{t === 'PF' ? 'Pessoa Física' : 'Pessoa Jurídica'}</div>
                  <div className="text-xs text-slate-500">{t === 'PF' ? 'CPF' : 'CNPJ'}</div>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Nome */}
        <div className="space-y-1">
          <label className="text-sm font-semibold text-slate-700">
            {form.type === 'PF' ? 'Nome Completo' : 'Razão Social'}
            <span className="text-red-500 ml-1">*</span>
          </label>
          <input
            type="text"
            placeholder={form.type === 'PF' ? 'Ex: Maria das Neves Silva' : 'Ex: Associação Cultural Santista'}
            value={form.legalName}
            onChange={(e) => setForm((prev) => ({ ...prev, legalName: e.target.value }))}
            className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm"
            required
          />
        </div>

        {/* Documento */}
        <div className="space-y-1">
          <label className="text-sm font-semibold text-slate-700">
            {form.type === 'PF' ? 'CPF' : 'CNPJ'}
            <span className="text-red-500 ml-1">*</span>
          </label>
          <input
            type="text"
            placeholder={form.type === 'PF' ? '000.000.000-00' : '00.000.000/0000-00'}
            value={form.documentNumber}
            onChange={(e) => handleDocumentChange(e.target.value)}
            onBlur={validateDocument}
            className={`w-full border focus:ring-1 px-4 py-2.5 rounded-xl transition outline-none text-sm font-mono ${
              docError
                ? 'border-red-400 focus:border-red-500 focus:ring-red-500'
                : 'border-slate-200 focus:border-sky-600 focus:ring-sky-600'
            }`}
            required
          />
          {docError && (
            <p className="text-xs text-red-600 font-semibold">{docError}</p>
          )}
        </div>

        {/* Biografia */}
        <div className="space-y-1">
          <label className="text-sm font-semibold text-slate-700">
            Biografia / Histórico Cultural{' '}
            <span className="text-slate-400 font-normal">(opcional)</span>
          </label>
          <textarea
            placeholder="Descreva a trajetória cultural, obras, projetos realizados..."
            value={form.bio}
            onChange={(e) => setForm((prev) => ({ ...prev, bio: e.target.value }))}
            rows={4}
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
            {loading ? 'Cadastrando...' : 'Cadastrar Agente'}
          </button>
        </div>
      </form>
    </div>
  )
}
