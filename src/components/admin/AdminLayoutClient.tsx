'use client'
import { signOut } from 'next-auth/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { UserRole } from '@/lib/types'

interface Props {
  user: { id: string; name?: string | null; email?: string | null; role: UserRole } | null
  children: React.ReactNode
}

export default function AdminLayoutClient({ user, children }: Props) {
  const pathname = usePathname()

  // login 頁不顯示 sidebar
  if (!user || pathname === '/admin/login') {
    return <>{children}</>
  }

  const navItems = [
    { href: '/admin/orders', label: '訂單管理' },
    { href: '/admin/checkout', label: '結帳' },
    { href: '/admin/menu', label: '菜單管理' },
    ...(user.role === 'admin' ? [
      { href: '/admin/tables', label: '餐桌管理' },
      { href: '/admin/members', label: '成員管理' },
    ] : []),
  ]

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="w-60 bg-gray-900 text-white flex flex-col fixed h-full">
        <div className="p-4 border-b border-gray-700">
          <h1 className="font-bold text-lg">Easy Dine</h1>
          <p className="text-xs text-gray-400 mt-1">{user.name}</p>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map(item => (
            <Link
              key={item.href}
              href={item.href}
              className={`block px-3 py-2 rounded text-sm ${
                pathname.startsWith(item.href)
                  ? 'bg-gray-700 text-white'
                  : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-700">
          <button
            onClick={() => signOut({ callbackUrl: '/admin/login' })}
            className="w-full px-3 py-2 text-sm text-gray-300 hover:bg-gray-800 rounded text-left"
          >
            登出
          </button>
        </div>
      </aside>
      {/* Main content */}
      <main className="ml-60 flex-1 p-6">
        {children}
      </main>
    </div>
  )
}
