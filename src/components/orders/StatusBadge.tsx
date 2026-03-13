import type { OrderStatus } from '@/lib/types'
import { ORDER_STATUS_LABELS } from '@/lib/types'

const STATUS_STYLES: Record<OrderStatus, string> = {
  preparing: 'bg-yellow-100 text-yellow-800',
  served: 'bg-blue-100 text-blue-800',
  paid: 'bg-green-100 text-green-800',
}

interface StatusBadgeProps {
  status: OrderStatus
  className?: string
}

export default function StatusBadge({ status, className = '' }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_STYLES[status]} ${className}`}
    >
      {ORDER_STATUS_LABELS[status]}
    </span>
  )
}
