import type { VendorPaymentMethod } from './schema'

export const VENDOR_PAYMENT_METHOD_LABEL: Record<VendorPaymentMethod, string> = {
  efectivo: 'Efectivo',
  transferencia_bac: 'Transferencias BAC',
}
