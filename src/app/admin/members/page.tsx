'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import type { Profile, UserRole } from '@/lib/types'
import { USER_ROLE_LABELS } from '@/lib/types'

type MemberWithEmail = Profile & { email: string }

function RoleBadge({ role }: { role: UserRole }) {
  const classMap: Record<UserRole, string> = {
    admin: 'bg-purple-100 text-purple-800',
    waiter: 'bg-blue-100 text-blue-800',
    cashier: 'bg-orange-100 text-orange-800',
  }
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${classMap[role]}`}
    >
      {USER_ROLE_LABELS[role]}
    </span>
  )
}

function StatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
        isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
      }`}
    >
      {isActive ? '啟用' : '停用'}
    </span>
  )
}

export default function MembersPage() {
  const { data: session } = useSession()
  const currentUserId = session?.user?.id ?? null

  const [members, setMembers] = useState<MemberWithEmail[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // 新增成員 Dialog
  const [addOpen, setAddOpen] = useState(false)
  const [addForm, setAddForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'waiter' as UserRole,
  })
  const [addLoading, setAddLoading] = useState(false)
  const [addError, setAddError] = useState<string | null>(null)

  // 編輯成員 Dialog
  const [editOpen, setEditOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<MemberWithEmail | null>(null)
  const [editForm, setEditForm] = useState({
    name: '',
    role: 'waiter' as UserRole,
    is_active: true,
  })
  const [editLoading, setEditLoading] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)

  useEffect(() => {
    fetchMembers()
  }, [])

  const fetchMembers = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/members')
      if (!res.ok) {
        const data = await res.json()
        setError(data.error ?? '載入失敗')
        return
      }
      const data = await res.json()
      setMembers(data)
    } catch {
      setError('網路錯誤')
    } finally {
      setLoading(false)
    }
  }

  const handleAdd = async () => {
    setAddLoading(true)
    setAddError(null)
    try {
      const res = await fetch('/api/admin/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(addForm),
      })
      const data = await res.json()
      if (!res.ok) {
        setAddError(data.error ?? '新增失敗')
        return
      }
      setMembers((prev) => [...prev, data])
      setAddOpen(false)
      setAddForm({ name: '', email: '', password: '', role: 'waiter' })
    } catch {
      setAddError('網路錯誤')
    } finally {
      setAddLoading(false)
    }
  }

  const openEdit = (member: MemberWithEmail) => {
    setEditTarget(member)
    setEditForm({ name: member.name, role: member.role, is_active: member.is_active })
    setEditError(null)
    setEditOpen(true)
  }

  const handleEdit = async () => {
    if (!editTarget) return
    setEditLoading(true)
    setEditError(null)
    try {
      const res = await fetch(`/api/admin/members/${editTarget.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      })
      const data = await res.json()
      if (!res.ok) {
        setEditError(data.error ?? '更新失敗')
        return
      }
      setMembers((prev) => prev.map((m) => (m.id === editTarget.id ? data : m)))
      setEditOpen(false)
    } catch {
      setEditError('網路錯誤')
    } finally {
      setEditLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">成員管理</h1>
          <p className="mt-1 text-sm text-gray-500">管理後台工作人員帳號</p>
        </div>
        <Button onClick={() => { setAddError(null); setAddOpen(true) }}>
          + 新增成員
        </Button>
      </div>

      {error && (
        <div className="rounded-md bg-red-50 p-4 text-sm text-red-700">{error}</div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16 text-gray-400">載入中...</div>
      ) : (
        <div className="rounded-lg border bg-white shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>姓名</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>角色</TableHead>
                <TableHead>狀態</TableHead>
                <TableHead>建立時間</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-12 text-center text-gray-400">
                    尚無成員資料
                  </TableCell>
                </TableRow>
              ) : (
                members.map((member) => (
                  <TableRow key={member.id}>
                    <TableCell className="font-medium">
                      {member.name}
                      {member.id === currentUserId && (
                        <span className="ml-2 text-xs text-gray-400">(我)</span>
                      )}
                    </TableCell>
                    <TableCell className="text-gray-600">{member.email}</TableCell>
                    <TableCell>
                      <RoleBadge role={member.role} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge isActive={member.is_active} />
                    </TableCell>
                    <TableCell className="text-gray-500 text-sm">
                      {new Date(member.created_at).toLocaleDateString('zh-TW')}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEdit(member)}
                      >
                        編輯
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {/* 新增成員 Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>新增成員</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {addError && (
              <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">{addError}</div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="add-name">姓名</Label>
              <Input
                id="add-name"
                placeholder="請輸入姓名"
                value={addForm.name}
                onChange={(e) => setAddForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="add-email">Email</Label>
              <Input
                id="add-email"
                type="email"
                placeholder="請輸入 Email"
                value={addForm.email}
                onChange={(e) => setAddForm((f) => ({ ...f, email: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="add-password">密碼</Label>
              <Input
                id="add-password"
                type="password"
                placeholder="請輸入密碼（至少 6 碼）"
                value={addForm.password}
                onChange={(e) => setAddForm((f) => ({ ...f, password: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>角色</Label>
              <Select
                value={addForm.role}
                onValueChange={(v) => setAddForm((f) => ({ ...f, role: v as UserRole }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">管理員</SelectItem>
                  <SelectItem value="waiter">服務員</SelectItem>
                  <SelectItem value="cashier">櫃檯人員</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)} disabled={addLoading}>
              取消
            </Button>
            <Button onClick={handleAdd} disabled={addLoading}>
              {addLoading ? '處理中...' : '新增'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 編輯成員 Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>編輯成員 — {editTarget?.email}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {editError && (
              <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">{editError}</div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="edit-name">姓名</Label>
              <Input
                id="edit-name"
                placeholder="請輸入姓名"
                value={editForm.name}
                onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>角色</Label>
              <Select
                value={editForm.role}
                onValueChange={(v) => setEditForm((f) => ({ ...f, role: v as UserRole }))}
                disabled={editTarget?.id === currentUserId}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">管理員</SelectItem>
                  <SelectItem value="waiter">服務員</SelectItem>
                  <SelectItem value="cashier">櫃檯人員</SelectItem>
                </SelectContent>
              </Select>
              {editTarget?.id === currentUserId && (
                <p className="text-xs text-gray-400">無法修改自己的角色</p>
              )}
            </div>
            <div className="flex items-center justify-between rounded-lg border p-4">
              <div>
                <p className="text-sm font-medium">帳號狀態</p>
                <p className="text-xs text-gray-500">停用後該成員將無法登入</p>
              </div>
              <Switch
                checked={editForm.is_active}
                onCheckedChange={(v) => setEditForm((f) => ({ ...f, is_active: v }))}
                disabled={editTarget?.id === currentUserId}
              />
            </div>
            {editTarget?.id === currentUserId && (
              <p className="text-xs text-gray-400">無法停用自己的帳號</p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)} disabled={editLoading}>
              取消
            </Button>
            <Button onClick={handleEdit} disabled={editLoading}>
              {editLoading ? '更新中...' : '儲存'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
