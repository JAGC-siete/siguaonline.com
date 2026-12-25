import type { LucideIcon } from 'lucide-react'
import {
  Apple,
  BedDouble,
  Drumstick,
  Footprints,
  Hammer,
  HeartPulse,
  Leaf,
  MoreHorizontal,
  Palette,
  Scissors,
  Shirt,
  ShoppingBag,
  Soup,
  Wheat,
  Wrench,
} from 'lucide-react'
import type { VendorCategory } from './categories'

/** Iconos mínimos para escanear categorías (mercado local, no dashboard). */
export const VENDOR_CATEGORY_ICON: Record<VendorCategory, LucideIcon> = {
  comida: Soup,
  verduras: Leaf,
  frutas: Apple,
  carnes: Drumstick,
  granos: Wheat,
  abarrotes: ShoppingBag,
  ropa: Shirt,
  calzado: Footprints,
  artesanias: Palette,
  ferreteria: Hammer,
  salud: HeartPulse,
  belleza: Scissors,
  hospedaje: BedDouble,
  servicios: Wrench,
  otros: MoreHorizontal,
}
