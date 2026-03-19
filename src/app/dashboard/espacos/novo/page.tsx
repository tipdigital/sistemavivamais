'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { maskPhone } from '@/lib/utils'
import { SPACE_TYPE_OPTIONS } from '@/types/database'

const AMENITIES_OPTIONS = [
  'Palco', 'Iluminação Cênica', 'Som Profissional', 'Camarim',
  'Ar-Condicionado', 'Projetor', 'Wi-Fi', 'Estacionamento',
  'Rampa de Acesso', 'Banheiro Acessível', 'Cozinha Industrial',
  'Área Externa', 'Depósito', 'Segurança 24h',
]

export default function NovoEspacoPage() {
  const router = useRouter()
  const supabase = createClient()

  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([])

  const [form, setForm] = useState({
    name: '',
    type: 'outro',
    capacity: '',
    area_sqm: '',
    address: '',
    description: '',
    responsible_name: '',
    responsible_phone: '',
    accessibility: false,
  })

  function setField(key: keyof typeof form, value: string | boolean) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function toggleAmenity(item: string) {
    setSelectedAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrorMsg('')

    if (!form.name.trim()) {
      setErrorMsg('O nome do espaço é obrigatório.')
      return
    }

    setLoading(true)

    const { error } = await supabase.from('spaces').insert({
      name: form.name.trim(),
      type: form.type,
      capacity: form.capacity ? parseInt(form.capacity) : null,
      area_sqm: form.area_sqm ? parseFloat(form.area_sqm) : null,
      address: form.address.trim() || null,
      description: form.description.trim() || null,
      responsible_name: form.responsible_name.trim() || null,
      responsible_phone: form.responsible_phone.replace(/\D/g, '') || null,
      accessibility: form.accessibility,
      amenities: selectedAmenities.length > 0 ? selectedAmenities : null,
      is_active: true,
    })

    if (error) {
      setErrorMsg(error.message)
      setLoading(false)
    } else {
      router.push('/dashboard/espacos')
      router.refresh()
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="space-y-1">
        <Link href="/dashboard/espacos" className="text-sm text-sky-600 hover:underline">
          ← Voltar para Espaços
        </Link>
        <h1 className="text-2xl font-black tracking-tight text-slate-900">Cadastrar Espaço</h1>
        <p className="text-sm text-slate-500">
          Cadastre um teatro, museu, galeria ou outro espaço cultural gerenciado pela SECULT.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm font-semibold">
            {errorMsg}
          </div>
        )}

        {/* Identificação */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-800">Identificação</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1 sm:col-span-2">
              <label className="text-sm font-semibold text-slate-700">
                Nome do Espaço <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                placeholder="Ex: Teatro Guarany"
                value={form.name}
                onChange={(e) => setField('name', e.target.value)}
                className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Tipo</label>
              <select
                value={form.type}
                onChange={(e) => setField('type', e.target.value)}
                className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm bg-white"
              >
                {SPACE_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Endereço</label>
              <input
                type="text"
                placeholder="Ex: Rua XV de Novembro, 95 — Centro"
                value={form.address}
                onChange={(e) => setField('address', e.target.value)}
                className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-sm font-semibold text-slate-700">Descrição / Finalidade</label>
            <textarea
              placeholder="Descreva o espaço, sua história, usos possíveis e diferenciais..."
              value={form.description}
              onChange={(e) => setField('description', e.target.value)}
              rows={3}
              className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm resize-none"
            />
          </div>
        </div>

        {/* Capacidade e Dimensões */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-800">Capacidade</h2>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">
                Capacidade (pessoas)
              </label>
              <input
                type="number"
                min="0"
                placeholder="Ex: 250"
                value={form.capacity}
                onChange={(e) => setField('capacity', e.target.value)}
                className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">
                Área (m²)
              </label>
              <input
                type="number"
                min="0"
                placeholder="Ex: 450"
                value={form.area_sqm}
                onChange={(e) => setField('area_sqm', e.target.value)}
                className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm font-mono"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="accessibility"
              checked={form.accessibility}
              onChange={(e) => setField('accessibility', e.target.checked)}
              className="w-4 h-4 text-sky-600 rounded border-slate-300 focus:ring-sky-500"
            />
            <label htmlFor="accessibility" className="text-sm font-semibold text-slate-700 cursor-pointer">
              ♿ Espaço possui acessibilidade para pessoas com deficiência
            </label>
          </div>
        </div>

        {/* Infraestrutura */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-800">Infraestrutura Disponível</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {AMENITIES_OPTIONS.map((item) => (
              <label
                key={item}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border cursor-pointer transition text-sm ${
                  selectedAmenities.includes(item)
                    ? 'border-sky-400 bg-sky-50 text-sky-700 font-semibold'
                    : 'border-slate-200 text-slate-600 hover:border-slate-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={selectedAmenities.includes(item)}
                  onChange={() => toggleAmenity(item)}
                  className="hidden"
                />
                {selectedAmenities.includes(item) ? '✓ ' : ''}{item}
              </label>
            ))}
          </div>
        </div>

        {/* Responsável */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-800">Responsável pelo Espaço</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Nome do Responsável</label>
              <input
                type="text"
                placeholder="Ex: Carlos Mendes"
                value={form.responsible_name}
                onChange={(e) => setField('responsible_name', e.target.value)}
                className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Telefone</label>
              <input
                type="text"
                placeholder="(13) 98765-4321"
                value={form.responsible_phone}
                onChange={(e) =>
                  setField('responsible_phone', maskPhone(e.target.value))
                }
                className="w-full border border-slate-200 focus:border-sky-600 focus:ring-1 focus:ring-sky-600 px-4 py-2.5 rounded-xl transition outline-none text-sm font-mono"
              />
            </div>
          </div>
        </div>

        {/* Ações */}
        <div className="flex items-center gap-3 justify-end">
          <Link
            href="/dashboard/espacos"
            className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50 transition"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-sky-400 text-white font-semibold text-sm shadow-sm transition"
          >
            {loading ? 'Salvando...' : 'Cadastrar Espaço'}
          </button>
        </div>
      </form>
    </div>
  )
}
