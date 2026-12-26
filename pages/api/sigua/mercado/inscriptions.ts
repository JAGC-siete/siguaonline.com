/**
 * Recibe solicitudes de registro de negocio y reclamos de fichas desde /inscripcion.
 * Sin sesión. No crea ni cambia fichas, ni escribe en leads/sites.
 */

import { randomUUID } from 'crypto'
import type { NextApiRequest, NextApiResponse } from 'next'
import { logger } from '../../../../lib/logger'
import { maskEmail } from '../../../../lib/privacy'
import { PUBLIC_LEAD_LIMIT, withRateLimit } from '../../../../lib/rate-limit'
import { getResendFrom } from '../../../../lib/mercado/resend-from'
import { createAdminClient } from '../../../../lib/supabase/admin'
import {
  buildMercadoInscriptionNotification,
  mercadoInscriptionNotifyEmail,
} from '../../../../lib/mercado/inscription-email'
import {
  looksLikeInscriptionBot,
  MERCADO_CLAIM_UNAVAILABLE_MESSAGE,
  mercadoInscriptionFieldErrors,
  mercadoInscriptionToApplicationRow,
  parseMercadoInscription,
  VENDOR_APPLICATIONS_TABLE,
} from '../../../../lib/mercado/inscription-schema'
import { decodeJpeg } from '../../../../lib/mercado/decode-jpeg'
import { MERCADO_APPLICATION_PHOTOS_BUCKET } from '../../../../lib/mercado/paths'
import { VENDORS_TABLE } from '../../../../lib/mercado/schema'

/** Four photos of 1 MB in base64, plus the text. */
export const config = { api: { bodyParser: { sizeLimit: '6mb' } } }

const BURST_WINDOW_MS = 60 * 1000
const BURST_MAX = 8
const SAVE_FAILED_MESSAGE =
  'No pudimos guardar tu solicitud. Intenta de nuevo en unos minutos o escríbenos por WhatsApp.'

type Supabase = ReturnType<typeof createAdminClient>

async function hasRecentBurst(supabase: Supabase): Promise<boolean> {
  const since = new Date(Date.now() - BURST_WINDOW_MS).toISOString()
  const { count, error } = await supabase
    .from(VENDOR_APPLICATIONS_TABLE)
    .select('id', { count: 'exact', head: true })
    .gte('created_at', since)

  if (error) {
    logger.warn('No se pudo verificar ráfaga de solicitudes de inscripción', { error: error.message })
    return false
  }

  return (count ?? 0) >= BURST_MAX
}

type ClaimedVendor = { id: string; name: string; slug: string }

/** Only a published listing that nobody has confirmed can be claimed. */
async function findClaimableVendor(supabase: Supabase, slug: string): Promise<ClaimedVendor | null> {
  const { data, error } = await supabase
    .from(VENDORS_TABLE)
    .select('id, name, slug')
    .eq('slug', slug)
    .eq('status', 'active')
    .eq('is_unclaimed', true)
    .maybeSingle()

  if (error) throw new Error(error.message)
  return data as ClaimedVendor | null
}

/**
 * A photo that fails is skipped: losing one is better than losing the owner's request. The answer
 * and the notice say how many were kept.
 */
async function storePhotos(supabase: Supabase, photos: string[]): Promise<string[]> {
  const folder = randomUUID()
  const stored = await Promise.all(
    photos.map(async (photo, index) => {
      const bytes = decodeJpeg(photo)
      if (!bytes) return null
      const path = `${folder}/${index + 1}.jpg`
      const { error } = await supabase.storage
        .from(MERCADO_APPLICATION_PHOTOS_BUCKET)
        .upload(path, bytes, { contentType: 'image/jpeg', upsert: false })
      if (error) logger.error('No se pudo guardar una foto de inscripción', { error: error.message })
      return error ? null : path
    })
  )
  return stored.filter((path): path is string => path !== null)
}

async function sendNotification(params: {
  to: string
  subject: string
  html: string
}): Promise<{ ok: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return { ok: false, error: 'RESEND_API_KEY ausente' }

  const { Resend } = await import('resend')
  const resend = new Resend(apiKey)
  const sent = await resend.emails.send({
    from: getResendFrom(),
    to: params.to,
    subject: params.subject,
    html: params.html,
  })

  return sent.error ? { ok: false, error: sent.error.message } : { ok: true }
}

async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ success: false, error: 'Método no permitido' })
  }

  const parsed = parseMercadoInscription(req.body)
  if (!parsed.success) {
    const fields = mercadoInscriptionFieldErrors(parsed.error)
    return res.status(400).json({
      success: false,
      error: Object.values(fields)[0] ?? 'Revisa los datos e intenta de nuevo.',
      fields,
    })
  }

  const inscription = parsed.data

  if (looksLikeInscriptionBot(inscription)) {
    logger.info('Solicitud de inscripción descartada por honeypot')
    return res.status(200).json({
      success: true,
      message: 'Solicitud recibida',
    })
  }

  let supabase: ReturnType<typeof createAdminClient>
  try {
    supabase = createAdminClient()
  } catch (err: unknown) {
    logger.error('Cliente admin no disponible para inscripción', {
      error: err instanceof Error ? err.message : 'Unknown',
    })
    return res.status(503).json({
      success: false,
      error: SAVE_FAILED_MESSAGE,
    })
  }

  const receivedAt = new Date()

  if (await hasRecentBurst(supabase)) {
    logger.warn('Ráfaga de solicitudes de inscripción al directorio')
    return res.status(429).json({
      success: false,
      error: 'Demasiados envíos. Intenta en unos minutos.',
    })
  }

  let claim: ClaimedVendor | null = null
  let applicationId: string
  let photoPaths: string[] = []
  try {
    if (inscription.claimSlug) {
      claim = await findClaimableVendor(supabase, inscription.claimSlug)
      // Never fall back to a normal request: the owner would expect their listing to change.
      if (!claim) {
        return res.status(409).json({ success: false, error: MERCADO_CLAIM_UNAVAILABLE_MESSAGE })
      }
    }

    photoPaths = await storePhotos(supabase, inscription.photos)

    const { data, error } = await supabase
      .from(VENDOR_APPLICATIONS_TABLE)
      .insert(mercadoInscriptionToApplicationRow(inscription, receivedAt, claim?.id ?? null, photoPaths))
      .select('id')
      .single()

    if (error) throw new Error(error.message)
    applicationId = (data as { id: string }).id
  } catch (err: unknown) {
    logger.error('No se pudo guardar la solicitud de inscripción', {
      error: err instanceof Error ? err.message : 'Unknown',
    })
    // Without its request nobody would ever find or delete them.
    if (photoPaths.length > 0) {
      await supabase.storage.from(MERCADO_APPLICATION_PHOTOS_BUCKET).remove(photoPaths)
    }
    return res.status(500).json({
      success: false,
      error: SAVE_FAILED_MESSAGE,
    })
  }

  const notifyEmail = mercadoInscriptionNotifyEmail()
  const mail = buildMercadoInscriptionNotification({
    inscription,
    receivedAt,
    claim,
    photosSaved: photoPaths.length,
  })

  try {
    const sent = await sendNotification({
      to: notifyEmail,
      subject: mail.subject,
      html: mail.html,
    })

    if (sent.ok) {
      await supabase
        .from(VENDOR_APPLICATIONS_TABLE)
        .update({ notified_at: new Date().toISOString() })
        .eq('id', applicationId)
    } else {
      logger.error('Aviso de inscripción no enviado', {
        applicationId,
        to: maskEmail(notifyEmail),
        error: sent.error,
      })
    }
  } catch (err: unknown) {
    logger.error('Error enviando el aviso de inscripción', {
      applicationId,
      error: err instanceof Error ? err.message : 'Unknown',
    })
  }

  logger.info('Solicitud de inscripción recibida', { applicationId, claim: Boolean(claim) })

  return res.status(200).json({
    success: true,
    message: 'Solicitud recibida',
    photosSaved: photoPaths.length,
  })
}

export default withRateLimit(PUBLIC_LEAD_LIMIT, handler)
