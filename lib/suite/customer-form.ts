import type { FormErrors } from './agenda'

export interface CustomerFormInput {
  name: string
  phone: string
  email: string
  notes: string
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Mismos límites que la tabla customers, en palabras del owner. */
export function validateCustomerForm(form: CustomerFormInput): FormErrors<keyof CustomerFormInput> {
  const errors: FormErrors<keyof CustomerFormInput> = {}
  const name = form.name.trim()
  if (!name) errors.name = 'Escribe el nombre del cliente.'
  else if (name.length > 120) errors.name = 'El nombre es muy largo (máximo 120 letras).'

  const phone = form.phone.trim()
  const digits = phone.replace(/\D/g, '')
  if (phone && digits.length < 7) errors.phone = 'El número parece incompleto (mínimo 7 dígitos).'
  else if (phone.length > 30) errors.phone = 'El número es muy largo.'

  const email = form.email.trim()
  if (email && !EMAIL_PATTERN.test(email)) errors.email = 'Revisa el correo, parece incompleto.'

  if (form.notes.length > 1000) errors.notes = 'Las notas pasan de 1,000 letras. Acórtalas un poco.'
  return errors
}
