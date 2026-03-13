export type UserRole = 'admin' | 'waiter' | 'cashier'
export type OrderStatus = 'preparing' | 'served' | 'paid'

export interface Profile {
  id: string
  name: string
  email: string
  role: UserRole
  is_active: boolean
  created_at: string
}

export interface Table {
  id: number
  number: number
  is_active: boolean
}

export interface Category {
  id: number
  name: string
  sort_order: number
}

export interface MenuItem {
  id: number
  category_id: number
  name: string
  description: string | null
  price: number
  image_url: string | null
  is_available: boolean
  sort_order: number
}

export interface MenuItemWithCategory extends MenuItem {
  category: Category
}

export interface Order {
  id: string
  table_number: number
  status: OrderStatus
  total_amount: number
  created_at: string
  updated_at: string
}

export interface OrderItem {
  id: number
  order_id: string
  menu_item_id: number | null
  name: string
  price: number
  quantity: number
  note: string | null
}

export interface OrderWithItems extends Order {
  order_items: OrderItem[]
}

export interface CartItem {
  menuItem: MenuItem
  quantity: number
  note: string
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  preparing: '準備中',
  served: '上菜完成',
  paid: '已結帳',
}

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  admin: '管理員',
  waiter: '服務員',
  cashier: '櫃檯人員',
}
