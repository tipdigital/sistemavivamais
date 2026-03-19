'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: '📊', exact: true },
  { href: '/dashboard/agentes', label: 'Agentes', icon: '👥' },
  { href: '/dashboard/editais', label: 'Editais', icon: '📄' },
  { href: '/dashboard/projetos', label: 'Projetos', icon: '📋' },
  { href: '/dashboard/eventos', label: 'Eventos', icon: '📅' },
  { href: '/dashboard/espacos', label: 'Espaços', icon: '🏛️' },
]

export function SidebarNav() {
  const pathname = usePathname()

  return (
    <nav className="flex-1 flex flex-col space-y-1">
      {navItems.map((item) => {
        const isActive = item.exact
          ? pathname === item.href
          : pathname.startsWith(item.href)

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex items-center space-x-2.5 text-sm font-semibold px-3 py-2.5 rounded-xl transition',
              isActive
                ? 'bg-sky-50 text-sky-700'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-800'
            )}
          >
            <span className="text-base">{item.icon}</span>
            <span>{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
