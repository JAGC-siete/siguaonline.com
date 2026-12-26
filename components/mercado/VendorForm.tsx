import { useState, type FormEvent, type ReactNode } from 'react'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Textarea } from '../ui/textarea'
import { VENDOR_CATEGORIES, VENDOR_CATEGORY_LABEL, type VendorCategory } from '../../lib/mercado/categories'
import { VENDOR_PAYMENT_METHOD_LABEL } from '../../lib/mercado/payments'
import { opsFetch } from '../../lib/auth/client-session'
import { MERCADO_VENDORS_UPLOAD_API_PATH } from '../../lib/mercado/paths'
import { MAX_PHOTOS, photoAlt, type GalleryPhoto } from '../../lib/mercado/photos'
import { shrinkPhoto, toBase64 } from '../../lib/mercado/shrink-photo'
import {
  parseCreateVendor,
  type CreateVendorPayload,
  type VendorPaymentMethod,
  type VendorStatus,
} from '../../lib/mercado/schema'
import { slugifyVendorName } from '../../lib/mercado/slug'
import {
  dateInputToIsoEndOfDay,
  defaultVipExpiresAt,
  toDateInputValue,
} from '../../lib/mercado/vip'

const fieldClass = 'bg-white/10 text-white placeholder:text-gray-400'

export interface VendorFormValues {
  name: string
  slug: string
  category: VendorCategory | ''
  description: string
  whatsapp: string
  phone: string
  contactEmail: string
  logoUrl: string
  /** The first one is the cover. alt '' = written from the business name when saving. */
  photos: GalleryPhoto[]
  stallLocation: string
  address: string
  latitude: string
  longitude: string
  hoursNote: string
  products: string[]
  paymentMethods: VendorPaymentMethod[]
  status: VendorStatus
  featured: boolean
  isUnclaimed: boolean
  vipExpiresAt: string
  vipNotes: string
}

const EMPTY_VALUES: VendorFormValues = {
  name: '',
  slug: '',
  category: '',
  description: '',
  whatsapp: '',
  phone: '',
  contactEmail: '',
  logoUrl: '',
  photos: [],
  stallLocation: '',
  address: '',
  latitude: '',
  longitude: '',
  hoursNote: '',
  products: ['', '', '', '', ''],
  paymentMethods: [],
  status: 'active',
  featured: false,
  // Nobody has confirmed a listing the operator is typing in; ticking the box says otherwise.
  isUnclaimed: true,
  vipExpiresAt: '',
  vipNotes: '',
}

/** '' = no coordinate. Anything that is not a number becomes NaN, which the schema refuses. */
function coordinateValue(text: string): number | null {
  return text.trim() === '' ? null : Number(text)
}

async function uploadImage(kind: 'logo' | 'product', file: Blob): Promise<string> {
  const dataBase64 = await toBase64(file)
  const res = await opsFetch(MERCADO_VENDORS_UPLOAD_API_PATH, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      kind,
      contentType: file.type,
      dataBase64,
    }),
  })
  const json = (await res.json().catch(() => ({}))) as { url?: string; error?: string }
  if (!res.ok || !json.url) throw new Error(json.error || 'No se pudo subir')
  return json.url
}

export default function VendorForm({
  initialValues,
  submitLabel,
  onValid,
  busy,
  submitError,
  approvingClaim,
  renderReview,
}: {
  initialValues?: Partial<VendorFormValues>
  submitLabel: string
  onValid: (payload: CreateVendorPayload) => void | Promise<void>
  busy?: boolean
  /** What the server answered; shown by the button, where the operator is looking. */
  submitError?: string | null
  /** Approving already confirms the owner, so the checkbox for it would only contradict it. */
  approvingClaim?: boolean
  /** Panel above the fields that can read them and copy a value into them. */
  renderReview?: (
    values: VendorFormValues,
    copy: (patch: Partial<VendorFormValues>) => void
  ) => ReactNode
}) {
  const [values, setValues] = useState<VendorFormValues>(() => ({
    ...EMPTY_VALUES,
    ...initialValues,
    products: [...(initialValues?.products ?? EMPTY_VALUES.products), '', '', '', '', ''].slice(0, 5),
    paymentMethods: initialValues?.paymentMethods ?? [],
  }))
  const [slugTouched, setSlugTouched] = useState(Boolean(initialValues?.slug))
  const [error, setError] = useState<string | null>(null)
  const [uploading, setUploading] = useState<string | null>(null)

  const effectiveSlug = slugTouched ? values.slug : slugifyVendorName(values.name)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const gallery = values.photos.map((photo, index) => ({
      src: photo.src,
      alt: photo.alt || photoAlt(values.name, index + 1),
    }))
    const vipExpiresIso = values.featured
      ? dateInputToIsoEndOfDay(values.vipExpiresAt) || defaultVipExpiresAt()
      : null
    const parsed = parseCreateVendor({
      name: values.name,
      slug: effectiveSlug,
      category: values.category,
      description: values.description,
      whatsapp: values.whatsapp,
      phone: values.phone,
      contactEmail: values.contactEmail,
      logoUrl: values.logoUrl,
      stallLocation: values.stallLocation,
      address: values.address,
      latitude: coordinateValue(values.latitude),
      longitude: coordinateValue(values.longitude),
      hoursNote: values.hoursNote,
      products: values.products,
      paymentMethods: values.paymentMethods,
      gallery,
      status: values.status,
      featured: values.featured,
      isUnclaimed: values.isUnclaimed,
      vipExpiresAt: vipExpiresIso,
      vipNotes: values.vipNotes || undefined,
    })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Datos inválidos')
      return
    }
    setError(null)
    await onValid(parsed.data)
  }

  async function onUploadLogo(file: File | undefined) {
    if (!file) return
    setUploading('logo')
    setError(null)
    try {
      const logoUrl = await uploadImage('logo', file)
      setValues((current) => ({ ...current, logoUrl }))
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al subir')
    } finally {
      setUploading(null)
    }
  }

  async function onUploadPhotos(files: File[]) {
    if (files.length === 0) return
    const room = MAX_PHOTOS - values.photos.length
    setUploading('photos')
    setError(files.length > room ? `Caben hasta ${MAX_PHOTOS} fotos. Subimos las primeras.` : null)
    try {
      for (const file of files.slice(0, room)) {
        const src = await uploadImage('product', await shrinkPhoto(file))
        setValues((current) => ({ ...current, photos: [...current.photos, { src, alt: '' }] }))
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al subir')
    } finally {
      setUploading(null)
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {renderReview?.(values, (patch) => setValues((current) => ({ ...current, ...patch })))}

      <div>
        <label htmlFor="vendor-name" className="mb-1 block text-sm font-medium text-gray-200">
          Nombre del negocio
        </label>
        <Input
          id="vendor-name"
          value={values.name}
          onChange={(event) => setValues((current) => ({ ...current, name: event.target.value }))}
          placeholder="Comedor El Patio"
          className={fieldClass}
        />
      </div>

      <div>
        <label htmlFor="vendor-slug" className="mb-1 block text-sm font-medium text-gray-200">
          Slug SEO
        </label>
        <Input
          id="vendor-slug"
          value={effectiveSlug}
          onChange={(event) => {
            setSlugTouched(true)
            setValues((current) => ({ ...current, slug: event.target.value }))
          }}
          placeholder="comedor-el-patio"
          className={fieldClass}
        />
      </div>

      <div>
        <label htmlFor="vendor-category" className="mb-1 block text-sm font-medium text-gray-200">
          Categoría
        </label>
        <select
          id="vendor-category"
          value={values.category}
          onChange={(event) =>
            setValues((current) => ({ ...current, category: event.target.value as VendorCategory }))
          }
          className={`h-10 w-full rounded-lg border border-white/20 px-3 ${fieldClass}`}
        >
          <option value="">Elige una categoría</option>
          {VENDOR_CATEGORIES.map((key) => (
            <option key={key} value={key}>
              {VENDOR_CATEGORY_LABEL[key]}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="vendor-description" className="mb-1 block text-sm font-medium text-gray-200">
          Descripción
        </label>
        <Textarea
          id="vendor-description"
          value={values.description}
          onChange={(event) => setValues((current) => ({ ...current, description: event.target.value }))}
          placeholder="Qué ofrece el negocio, en una o dos frases."
          className={fieldClass}
          rows={4}
        />
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-gray-200">Productos o servicios principales (de 1 a 5)</legend>
        <div className="grid gap-2">
          {values.products.map((product, index) => (
            <Input
              key={index}
              id={`vendor-product-${index}`}
              value={product}
              onChange={(event) =>
                setValues((current) => {
                  const products = [...current.products]
                  products[index] = event.target.value
                  return { ...current, products }
                })
              }
              aria-label={`Producto o servicio ${index + 1}`}
              placeholder={`Producto o servicio ${index + 1}`}
              className={fieldClass}
            />
          ))}
        </div>
      </fieldset>

      <div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="vendor-whatsapp" className="mb-1 block text-sm font-medium text-gray-200">
              WhatsApp
            </label>
            <Input
              id="vendor-whatsapp"
              value={values.whatsapp}
              onChange={(event) =>
                setValues((current) => ({ ...current, whatsapp: event.target.value }))
              }
              placeholder="9999-0000"
              inputMode="tel"
              className={fieldClass}
            />
          </div>
          <div>
            <label htmlFor="vendor-phone" className="mb-1 block text-sm font-medium text-gray-200">
              Teléfono para llamar
            </label>
            <Input
              id="vendor-phone"
              value={values.phone}
              onChange={(event) => setValues((current) => ({ ...current, phone: event.target.value }))}
              placeholder="2773-0000"
              inputMode="tel"
              className={fieldClass}
            />
          </div>
        </div>
        <p className="mt-1 text-xs text-white/60">Hace falta al menos uno de los dos.</p>
      </div>

      <div>
        <label htmlFor="vendor-contact-email" className="mb-1 block text-sm font-medium text-gray-200">
          Correo de login del locatario
        </label>
        <Input
          id="vendor-contact-email"
          type="email"
          value={values.contactEmail}
          onChange={(event) =>
            setValues((current) => ({ ...current, contactEmail: event.target.value }))
          }
          placeholder="locatario@ejemplo.com"
          autoComplete="email"
          className={fieldClass}
        />
        <p className="mt-1 text-xs text-white/60">
          Con este correo invita al locatario a crear su contraseña.
        </p>
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-gray-200">Formas de pago</legend>
        <p className="mb-2 text-xs text-white/60">
          Marca solo las que el negocio confirmó. Sin ninguna, la ficha no muestra esa sección.
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {(['efectivo', 'transferencia_bac'] as VendorPaymentMethod[]).map((method) => {
            const checked = values.paymentMethods.includes(method)
            return (
              <label
                key={method}
                className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-gray-200"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    setValues((current) => {
                      const paymentMethods = checked
                        ? current.paymentMethods.filter((item) => item !== method)
                        : [...current.paymentMethods, method]
                      return { ...current, paymentMethods }
                    })
                  }
                />
                {VENDOR_PAYMENT_METHOD_LABEL[method]}
              </label>
            )
          })}
        </div>
      </fieldset>

      <div>
        <label htmlFor="vendor-logo" className="mb-1 block text-sm font-medium text-gray-200">
          Logo / retrato
        </label>
        <Input
          id="vendor-logo"
          value={values.logoUrl}
          onChange={(event) => setValues((current) => ({ ...current, logoUrl: event.target.value }))}
          placeholder="Enlace o sube un archivo"
          className={fieldClass}
        />
        <input
          type="file"
          aria-label="Subir logo o retrato"
          accept="image/jpeg,image/png,image/webp"
          className="mt-2 block w-full text-xs text-gray-300"
          onChange={(event) => void onUploadLogo(event.target.files?.[0])}
        />
        {uploading === 'logo' ? <p className="mt-1 text-xs text-amber-200">Subiendo…</p> : null}
      </div>

      <fieldset>
        <legend className="mb-1 text-sm font-medium text-gray-200">
          Fotos ({values.photos.length} de {MAX_PHOTOS})
        </legend>
        <p className="mb-2 text-xs text-white/60">
          La primera es la portada: sale en el directorio y cuando alguien comparte la ficha.
        </p>
        {values.photos.length > 0 ? (
          <ul className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {values.photos.map((photo, index) => (
              <li key={photo.src} className="space-y-1">
                <img
                  src={photo.src}
                  alt={photo.alt || `Foto ${index + 1}`}
                  className="aspect-[4/3] w-full rounded-lg object-cover ring-1 ring-white/20"
                />
                <div className="flex flex-wrap gap-x-3 text-xs">
                  {index === 0 ? (
                    <span className="py-2 text-white/60">Portada</span>
                  ) : (
                    <button
                      type="button"
                      className="py-2 text-amber-200 underline-offset-2 hover:underline"
                      aria-label={`Usar la foto ${index + 1} de portada`}
                      onClick={() =>
                        setValues((current) => ({
                          ...current,
                          photos: [photo, ...current.photos.filter((item) => item !== photo)],
                        }))
                      }
                    >
                      Usar de portada
                    </button>
                  )}
                  <button
                    type="button"
                    className="py-2 text-amber-200 underline-offset-2 hover:underline"
                    aria-label={`Quitar la foto ${index + 1}`}
                    onClick={() =>
                      setValues((current) => ({
                        ...current,
                        photos: current.photos.filter((item) => item !== photo),
                      }))
                    }
                  >
                    Quitar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
        {values.photos.length < MAX_PHOTOS ? (
          <input
            type="file"
            multiple
            aria-label="Subir fotos del negocio"
            accept="image/*"
            className="block w-full text-xs text-gray-300"
            disabled={uploading === 'photos'}
            onChange={(event) => {
              const files = Array.from(event.target.files ?? [])
              event.target.value = ''
              void onUploadPhotos(files)
            }}
          />
        ) : null}
        {uploading === 'photos' ? <p className="mt-1 text-xs text-amber-200">Subiendo…</p> : null}
      </fieldset>

      <div>
        <label htmlFor="vendor-address" className="mb-1 block text-sm font-medium text-gray-200">
          Dirección o ubicación
        </label>
        <Input
          id="vendor-address"
          value={values.address}
          onChange={(event) => setValues((current) => ({ ...current, address: event.target.value }))}
          placeholder="Barrio El Centro, frente al parque"
          className={fieldClass}
        />
        <p className="mt-1 text-xs text-white/60">
          Si es un puesto del Mercado San Pablo, escríbelo abajo y deja esto vacío.
        </p>
      </div>

      <div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="vendor-latitude" className="mb-1 block text-sm font-medium text-gray-200">
              Latitud
            </label>
            <Input
              id="vendor-latitude"
              value={values.latitude}
              onChange={(event) =>
                setValues((current) => ({ ...current, latitude: event.target.value }))
              }
              placeholder="14.5978"
              className={fieldClass}
            />
          </div>
          <div>
            <label htmlFor="vendor-longitude" className="mb-1 block text-sm font-medium text-gray-200">
              Longitud
            </label>
            <Input
              id="vendor-longitude"
              value={values.longitude}
              onChange={(event) =>
                setValues((current) => ({ ...current, longitude: event.target.value }))
              }
              placeholder="-87.8311"
              className={fieldClass}
            />
          </div>
        </div>
        <p className="mt-1 text-xs text-white/60">Van las dos o ninguna.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="vendor-stall" className="mb-1 block text-sm font-medium text-gray-200">
            Puesto en el Mercado San Pablo
          </label>
          <Input
            id="vendor-stall"
            value={values.stallLocation}
            onChange={(event) =>
              setValues((current) => ({ ...current, stallLocation: event.target.value }))
            }
            placeholder="Pasillo 1, local 8"
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="vendor-hours" className="mb-1 block text-sm font-medium text-gray-200">
            Horario
          </label>
          <Input
            id="vendor-hours"
            value={values.hoursNote}
            onChange={(event) => setValues((current) => ({ ...current, hoursNote: event.target.value }))}
            placeholder="Lun–Sáb 6:00–15:00"
            className={fieldClass}
          />
          <p className="mt-1 text-xs text-white/60">Si no lo sabes, déjalo vacío.</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="vendor-status" className="mb-1 block text-sm font-medium text-gray-200">
            Visibilidad
          </label>
          <select
            id="vendor-status"
            value={values.status}
            onChange={(event) =>
              setValues((current) => ({ ...current, status: event.target.value as VendorStatus }))
            }
            className={`h-10 w-full rounded-lg border border-white/20 px-3 ${fieldClass}`}
          >
            <option value="active">Activo (público)</option>
            <option value="inactive">Inactivo (baja)</option>
          </select>
        </div>
        <label className="mt-6 flex items-center gap-2 text-sm text-gray-200">
          <input
            type="checkbox"
            checked={values.featured}
            onChange={(event) => {
              const featured = event.target.checked
              setValues((current) => ({
                ...current,
                featured,
                vipExpiresAt:
                  featured && !current.vipExpiresAt
                    ? toDateInputValue(defaultVipExpiresAt())
                    : featured
                      ? current.vipExpiresAt
                      : '',
              }))
            }}
          />
          Destacado (L. 1,500 al año): sale antes que los Básicos
        </label>
      </div>

      {values.featured ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="vendor-vip-expires" className="mb-1 block text-sm font-medium text-gray-200">
              Destacado hasta
            </label>
            <Input
              id="vendor-vip-expires"
              type="date"
              value={values.vipExpiresAt}
              onChange={(event) =>
                setValues((current) => ({ ...current, vipExpiresAt: event.target.value }))
              }
              className={fieldClass}
            />
          </div>
          <div>
            <label htmlFor="vendor-vip-notes" className="mb-1 block text-sm font-medium text-gray-200">
              Notas del pago
            </label>
            <Input
              id="vendor-vip-notes"
              value={values.vipNotes}
              onChange={(event) =>
                setValues((current) => ({ ...current, vipNotes: event.target.value }))
              }
              placeholder="Pagó 2026 · sticker entregado"
              className={fieldClass}
            />
          </div>
        </div>
      ) : null}

      {approvingClaim ? null : (
        <label className="flex items-start gap-2 text-sm text-gray-200">
          <input
            type="checkbox"
            className="mt-1"
            checked={!values.isUnclaimed}
            onChange={(event) => {
              const isUnclaimed = !event.target.checked
              setValues((current) => ({ ...current, isUnclaimed }))
            }}
          />
          <span>
            El dueño ya confirmó estos datos
            <span className="block text-xs text-white/60">
              Sin marcar, la ficha pública dice que nadie la ha reclamado y le ofrece al dueño
              actualizarla.
            </span>
          </span>
        </label>
      )}

      {error || submitError ? (
        <p role="alert" className="text-sm text-red-300">
          {error || submitError}
        </p>
      ) : null}

      <Button type="submit" disabled={busy || Boolean(uploading)}>
        {busy ? 'Guardando…' : submitLabel}
      </Button>
    </form>
  )
}
