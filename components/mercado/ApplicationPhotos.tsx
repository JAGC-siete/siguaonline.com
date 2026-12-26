import { useState } from 'react'
import { opsFetch } from '../../lib/auth/client-session'
import type { ApplicationPhoto, OperatorApplication } from '../../lib/mercado/claims'
import { MERCADO_APPLICATION_PHOTO_API_PATH } from '../../lib/mercado/paths'
import { MAX_PHOTOS, type GalleryPhoto } from '../../lib/mercado/photos'
import { Button } from '../ui/button'

/** Photos that came with a request. They are private until the operator uses them in the listing. */
export default function ApplicationPhotos({
  application,
  photos,
  onUse,
}: {
  application: OperatorApplication
  /** What the form has right now. */
  photos: GalleryPhoto[]
  onUse: (photos: GalleryPhoto[]) => void
}) {
  /** Request photo → public copy, to know which ones the form already has. */
  const [published, setPublished] = useState<Record<string, string>>({})
  const [busyPath, setBusyPath] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  if (application.photos.length === 0) return null

  async function publish(path: string): Promise<string> {
    const known = published[path]
    if (known) return known
    const res = await opsFetch(MERCADO_APPLICATION_PHOTO_API_PATH, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ applicationId: application.id, path }),
    })
    const body = (await res.json().catch(() => ({}))) as { url?: string; error?: string }
    if (!res.ok || !body.url) throw new Error(body.error || 'No se pudo usar la foto. Intenta de nuevo.')
    const { url } = body
    setPublished((current) => ({ ...current, [path]: url }))
    return url
  }

  async function onClick(photo: ApplicationPhoto) {
    setBusyPath(photo.path)
    setError(null)
    try {
      const src = await publish(photo.path)
      onUse([...photos, { src, alt: '' }])
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo usar la foto. Intenta de nuevo.')
    } finally {
      setBusyPath(null)
    }
  }

  return (
    <div className="border-t border-white/10 py-3">
      <p className="text-xs text-white/60">
        Fotos que envió. Solo las ves tú hasta que las uses en la ficha: revisa que sean del negocio.
      </p>
      <ul className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {application.photos.map((photo, index) => {
          const publicUrl = published[photo.path]
          const used = Boolean(publicUrl) && photos.some((item) => item.src === publicUrl)
          return (
            <li key={photo.path} className="space-y-2">
              <a href={photo.url} target="_blank" rel="noopener noreferrer" className="block">
                <img
                  src={photo.url}
                  alt={`Ver en grande la foto ${index + 1}`}
                  className="aspect-[4/3] w-full rounded-lg object-cover ring-1 ring-white/20"
                />
              </a>
              <Button
                type="button"
                size="sm"
                variant="outline"
                aria-label={`Usar la foto ${index + 1} en la ficha`}
                disabled={used || busyPath !== null || photos.length >= MAX_PHOTOS}
                onClick={() => void onClick(photo)}
              >
                {used ? 'Ya en la ficha' : busyPath === photo.path ? 'Copiando…' : 'Usar en la ficha'}
              </Button>
            </li>
          )
        })}
      </ul>
      {error ? (
        <p role="alert" className="mt-2 text-sm text-red-300">
          {error}
        </p>
      ) : null}
    </div>
  )
}
