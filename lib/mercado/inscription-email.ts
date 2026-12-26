/**
 * Aviso interno cuando un negocio envía una solicitud de registro o reclama su ficha.
 */

import {
  escapeHtml,
  liquidCta,
  liquidKeyValueTable,
  liquidParagraph,
  wrapLiquidEmail,
} from '../emails/liquid-layout'
import { formatDateTimeForHonduras } from '../timezone'
import { VENDOR_CATEGORY_LABEL } from './categories'
import { MERCADO_SEO } from './home'
import { mercadoInscriptionCanonical } from './meta'
import { mercadoApplicationsAdminPath, mercadoVendorPath } from './paths'
import { mercadoAbsoluteUrl } from './public-url'
import {
  mercadoPresencePlanNotifyLabel,
  type MercadoInscription,
} from './inscription-schema'

/** Destino de operación del MVP. No es secreto; se puede sobreescribir por env. */
export const MERCADO_INSCRIPTION_NOTIFY_DEFAULT = 'jorge7gomez@gmail.com'

export function mercadoInscriptionNotifyEmail(): string {
  const dedicated = process.env.MERCADO_INSCRIPTION_NOTIFY_EMAIL?.trim()
  if (dedicated) return dedicated
  const shared = process.env.NOTIFY_EMAIL?.trim()
  if (shared && shared.includes('@')) return shared
  return MERCADO_INSCRIPTION_NOTIFY_DEFAULT
}

export function buildMercadoInscriptionNotification(params: {
  inscription: MercadoInscription
  receivedAt: Date
  /** Listing the applicant says is theirs, as it is in the database. */
  claim?: { name: string; slug: string } | null
  /** Photos that were really stored; can be fewer than the ones sent. */
  photosSaved?: number
}): { subject: string; html: string } {
  const { inscription, receivedAt, claim, photosSaved = 0 } = params
  const photosSent = inscription.photos.length
  const adminUrl = mercadoAbsoluteUrl(mercadoApplicationsAdminPath())
  const claimUrl = claim ? mercadoAbsoluteUrl(mercadoVendorPath(claim.slug)) : null
  const planLabel = mercadoPresencePlanNotifyLabel(inscription.presencePlan)
  const title = claim ? 'Reclamo de una ficha' : 'Solicitud de registro de negocio'

  const bodyHtml = [
    liquidParagraph(
      claim
        ? `Alguien dice que la ficha de <strong>${escapeHtml(claim.name)}</strong> es de su negocio y pide actualizarla en ${escapeHtml(MERCADO_SEO.name)}.`
        : `Llegó una <strong>solicitud de registro de negocio</strong> a ${escapeHtml(MERCADO_SEO.name)} (${escapeHtml(mercadoInscriptionCanonical())}).`
    ),
    liquidKeyValueTable([
      ...(claim && claimUrl
        ? [{ label: 'Ficha reclamada', value: `${claim.name} (${claimUrl})`, emphasize: true }]
        : []),
      { label: 'Negocio', value: inscription.businessName, emphasize: true },
      { label: 'Propietario', value: inscription.merchantName },
      { label: 'Dirección o ubicación', value: inscription.stallNumber },
      { label: 'WhatsApp', value: inscription.whatsapp },
      ...(inscription.category
        ? [{ label: 'Categoría', value: VENDOR_CATEGORY_LABEL[inscription.category] }]
        : []),
      ...(inscription.description ? [{ label: 'Descripción', value: inscription.description }] : []),
      ...(inscription.hoursNote ? [{ label: 'Horario', value: inscription.hoursNote }] : []),
      {
        label: 'Fotos',
        value:
          photosSent === 0
            ? 'No envió'
            : photosSaved === photosSent
              ? String(photosSaved)
              : `${photosSaved} de ${photosSent}. Las demás no se guardaron: pídeselas por WhatsApp`,
      },
      { label: 'Plan', value: planLabel },
      {
        label: 'Autorización',
        value: claim
          ? 'Sí · declaró ser el dueño o tener su permiso, y autorizó publicar los datos del negocio'
          : 'Sí · autorizó publicar los datos del negocio',
      },
      { label: 'Estado', value: 'Recibida · pendiente de revisión' },
      { label: 'Recibido (HN)', value: formatDateTimeForHonduras(receivedAt) },
    ]),
    claimUrl ? liquidCta(claimUrl, 'Ver la ficha reclamada') : '',
    liquidParagraph(
      claim
        ? `La ficha no ha cambiado. Antes de aprobar, confirma que la persona es la dueña. Revisa el reclamo en ${escapeHtml(adminUrl)}.`
        : `No se creó ficha pública ni cuenta. Si eligió Destacado, el pago se coordina por WhatsApp. Revisa la solicitud en ${escapeHtml(adminUrl)}.`
    ),
  ].join('')

  const subject = claim
    ? `Reclamo de ficha — ${claim.name} (lo pide ${inscription.merchantName})`
    : `Solicitud de registro de negocio — ${inscription.businessName} (${inscription.stallNumber})`

  return {
    // A line break typed by the visitor would make the mail provider reject the notice.
    subject: subject.replace(/\s+/g, ' '),
    html: wrapLiquidEmail({
      title,
      subtitle: MERCADO_SEO.name,
      badge: 'Directorio',
      bodyHtml,
      footerNote:
        'Aviso automático del formulario público. La solicitud queda pendiente de revisión. Elegir Destacado no significa que ya haya un pago.',
    }),
  }
}
