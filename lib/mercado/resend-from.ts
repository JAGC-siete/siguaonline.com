export function getResendFrom(): string {
  return process.env.MERCADO_RESEND_FROM || 'Sigua Online <noreply@localhost>'
}

export function getNotifyEmail(): string | null {
  const raw = (process.env.NOTIFY_EMAIL || '').trim()
  return raw.includes('@') ? raw : null
}
