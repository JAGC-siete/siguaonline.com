import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react'
import { MAX_PHOTOS } from '../../lib/mercado/photos'
import { shrinkPhoto, UNREADABLE_PHOTO_MESSAGE } from '../../lib/mercado/shrink-photo'
import styles from './mercado.module.css'

export interface PickedPhoto {
  blob: Blob
  /** Object URL; also identifies the photo in the list. */
  previewUrl: string
}

/** Photo picker of the public form. Photos are shrunk here and travel with the rest of the request. */
export default function InscriptionPhotos({
  photos,
  onChange,
  onBusyChange,
  serverError,
}: {
  photos: PickedPhoto[]
  onChange: (photos: PickedPhoto[]) => void
  onBusyChange: (busy: boolean) => void
  serverError?: string
}) {
  const inputId = useId()
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  const latest = useRef(photos)
  latest.current = photos
  useEffect(() => () => latest.current.forEach((photo) => URL.revokeObjectURL(photo.previewUrl)), [])

  async function onPick(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    // Lets the same file be picked again after removing it.
    event.target.value = ''
    if (files.length === 0) return

    const room = MAX_PHOTOS - photos.length
    setProblem(files.length > room ? `Puedes enviar hasta ${MAX_PHOTOS} fotos. Dejamos las primeras.` : null)
    setBusy(true)
    onBusyChange(true)
    const added: PickedPhoto[] = []
    // One at a time: decoding several 12 MP photos together can crash the tab on a cheap phone.
    for (const file of files.slice(0, room)) {
      try {
        const blob = await shrinkPhoto(file)
        added.push({ blob, previewUrl: URL.createObjectURL(blob) })
      } catch {
        setProblem(UNREADABLE_PHOTO_MESSAGE)
      }
    }
    onChange([...photos, ...added])
    setBusy(false)
    onBusyChange(false)
  }

  function remove(photo: PickedPhoto) {
    URL.revokeObjectURL(photo.previewUrl)
    setProblem(null)
    onChange(photos.filter((item) => item !== photo))
  }

  const error = problem ?? serverError
  const full = photos.length >= MAX_PHOTOS

  return (
    <div>
      <p className={styles.inscriptionLabel}>Fotos de tu negocio (opcional)</p>
      <p id={`${inputId}-hint`} className={styles.inscriptionHint}>
        Hasta {MAX_PHOTOS}: tu local, tus productos o tu trabajo. La primera es la portada. Envía solo
        fotos tuyas.
      </p>

      {photos.length > 0 && (
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {photos.map((photo, index) => (
            <li key={photo.previewUrl}>
              <img
                src={photo.previewUrl}
                alt={index === 0 ? 'Foto 1, la portada' : `Foto ${index + 1}`}
                className="aspect-[4/3] w-full rounded-lg object-cover ring-1 ring-stone-200"
              />
              <button
                type="button"
                onClick={() => remove(photo)}
                aria-label={`Quitar la foto ${index + 1}`}
                className="min-h-10 text-sm font-semibold text-amber-900 underline"
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>
      )}

      {!full && (
        <label
          htmlFor={inputId}
          className="mt-3 flex min-h-12 cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-stone-400 bg-white px-4 py-3 text-sm font-semibold text-stone-800 focus-within:border-amber-700 focus-within:ring-2 focus-within:ring-amber-200"
        >
          {busy ? 'Preparando tus fotos…' : photos.length > 0 ? 'Agregar otra foto' : 'Elegir fotos'}
          <input
            id={inputId}
            name="photos"
            type="file"
            accept="image/*"
            multiple
            disabled={busy}
            onChange={(event) => void onPick(event)}
            aria-describedby={error ? `${inputId}-error ${inputId}-hint` : `${inputId}-hint`}
            className="sr-only"
          />
        </label>
      )}

      {error && (
        <p id={`${inputId}-error`} role="alert" className={styles.inscriptionError}>
          {error}
        </p>
      )}
    </div>
  )
}
