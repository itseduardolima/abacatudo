'use client'

import { HandCoins, Home } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { SettingsMenu } from './SettingsMenu'

// Barra flutuante do protótipo: pílula com 16px de margem, só o item ativo mostra rótulo (dentro de uma
// pílula lima). Início / Não é meu / Configurar (06-design-system-temas § Telas).
const LINKS = [
  { href: '/', label: 'Início', icon: Home },
  { href: '/charges', label: 'Não é meu', icon: HandCoins },
] as const

export function BottomNav() {
  const pathname = usePathname()

  return (
    <nav
      className="fixed inset-x-4 bottom-4 z-10 mx-auto flex h-16 max-w-[388px] items-center gap-1 rounded-pill bg-surface p-2 shadow-hair md:hidden"
      style={{ marginBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      {LINKS.map(({ href, label, icon: Icon }) => {
        const isActive = href === '/' ? pathname === '/' : pathname.startsWith(href)
        return (
          <Link
            key={href}
            href={href}
            className={
              isActive
                ? 'flex h-12 flex-none items-center gap-2 rounded-pill bg-primary px-[18px] text-sm font-semibold text-primary-ink'
                : 'flex h-12 flex-1 items-center justify-center rounded-pill text-text'
            }
          >
            <Icon size={22} strokeWidth={1.8} />
            {isActive && label}
          </Link>
        )
      })}
      <SettingsMenu triggerClassName="flex h-12 flex-1 items-center justify-center rounded-pill text-text" />
    </nav>
  )
}
