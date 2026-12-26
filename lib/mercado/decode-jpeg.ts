import { MAX_PHOTO_BYTES } from './photos'

/** Server only (Buffer). Bytes of a base64 JPEG, or null for anything else: the sender is anonymous. */
export function decodeJpeg(base64: string): Buffer | null {
  const bytes = Buffer.from(base64, 'base64')
  const isJpeg = bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  return isJpeg && bytes.length <= MAX_PHOTO_BYTES ? bytes : null
}
