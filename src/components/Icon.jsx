import {
  ArrowRight,
  BedDouble,
  Bell,
  ChevronDown,
  LayoutDashboard,
  MessageCircle,
  MoreHorizontal,
  Plus,
  ReceiptText,
  Search,
  ShieldCheck,
  UsersRound,
} from 'lucide-react'

const icons = {
  arrow: ArrowRight,
  bed: BedDouble,
  chat: MessageCircle,
  bell: Bell,
  chevron: ChevronDown,
  dots: MoreHorizontal,
  grid: LayoutDashboard,
  people: UsersRound,
  plus: Plus,
  receipt: ReceiptText,
  safe: ShieldCheck,
  search: Search,
}

export function Icon({ name, size = 19, ...props }) {
  const LucideIcon = icons[name]
  if (!LucideIcon) return null
  return <LucideIcon size={size} strokeWidth={1.7} aria-hidden="true" {...props} />
}
