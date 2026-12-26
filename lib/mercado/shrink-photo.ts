/**
 * Browser only. Turns a phone photo (3–12 MB) into a small JPEG before sending it, so it uploads on
 * mobile data. Drawing it again also drops its metadata, including where it was taken.
 */

import { fitWithin, MAX_PHOTO_BYTES } from './photos'

export const UNREADABLE_PHOTO_MESSAGE =
  'No pudimos abrir esa foto. Prueba con otra, o tómale una captura de pantalla y sube la captura.'

const QUALITY_STEPS = [0.8, 0.65, 0.5]

function toJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
}

async function loadImage(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    return image
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function shrinkPhoto(file: File): Promise<Blob> {
  const image = await loadImage(file).catch(() => null)
  if (!image) throw new Error(UNREADABLE_PHOTO_MESSAGE)

  const canvas = document.createElement('canvas')
  const { width, height } = fitWithin(image.naturalWidth, image.naturalHeight)
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error(UNREADABLE_PHOTO_MESSAGE)
  // JPEG has no transparency: without this a transparent PNG would come out black.
  context.fillStyle = '#fff'
  context.fillRect(0, 0, width, height)
  context.drawImage(image, 0, 0, width, height)

  for (const quality of QUALITY_STEPS) {
    const blob = await toJpeg(canvas, quality)
    if (blob && blob.size <= MAX_PHOTO_BYTES) return blob
  }
  throw new Error(UNREADABLE_PHOTO_MESSAGE)
}

export async function toBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}
