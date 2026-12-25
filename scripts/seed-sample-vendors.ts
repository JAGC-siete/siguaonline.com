/**
 * Loads (or removes) the five sample businesses of scripts/data/sample-vendors.ts.
 *   npm run seed:directory              add the ones that are missing
 *   npm run seed:directory -- --delete  remove them, except the ones an owner claimed or is claiming
 * .env.local usually points at the real database, so writing anywhere but localhost needs --remote.
 */
import { createClient } from '@supabase/supabase-js'
import { VENDOR_APPLICATIONS_TABLE } from '../lib/mercado/inscription-schema'
import { VENDORS_TABLE, parseCreateVendor } from '../lib/mercado/schema'
import { publicCardToInsert } from '../lib/mercado/vendors-db'
import { SAMPLE_VENDORS, sampleVendorKey } from './data/sample-vendors'

function requiredEnv(name: string): string {
  const value = (process.env[name] || '').trim()
  if (!value) throw new Error(`Falta ${name}`)
  return value
}

const say = (line: string) => process.stdout.write(`${line}\n`)

async function main() {
  const args = new Set(process.argv.slice(2))
  const url = requiredEnv('NEXT_PUBLIC_SUPABASE_URL')
  const host = new URL(url).hostname
  const isLocal = host === '127.0.0.1' || host === 'localhost'
  if (!isLocal && !args.has('--remote')) {
    throw new Error(`Esto escribiría en ${host}, que no es tu base local. Si es lo que quieres, agrega --remote.`)
  }

  const db = createClient(url, requiredEnv('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  say(`Base: ${host}`)
  const keys = SAMPLE_VENDORS.map(({ vendor }) => sampleVendorKey(vendor.slug))

  if (args.has('--delete')) {
    const { data: mine, error } = await db
      .from(VENDORS_TABLE)
      .select('id, slug')
      .in('created_by', keys)
      .eq('is_unclaimed', true)
    if (error) throw error

    const ids = (mine ?? []).map((row) => row.id as string)
    const { data: claims, error: claimsError } = await db
      .from(VENDOR_APPLICATIONS_TABLE)
      .select('claim_vendor_id')
      .in('claim_vendor_id', ids)
      .in('status', ['received', 'reviewed'])
    if (claimsError) throw claimsError

    const claimed = new Set((claims ?? []).map((row) => row.claim_vendor_id as string))
    for (const row of mine ?? []) {
      if (claimed.has(row.id)) say(`se queda   ${row.slug} (hay un reclamo pendiente)`)
    }
    const removable = ids.filter((id) => !claimed.has(id))
    const { data: removed, error: deleteError } = await db
      .from(VENDORS_TABLE)
      .delete()
      .in('id', removable)
      .in('created_by', keys)
      .eq('is_unclaimed', true)
      .select('slug')
    if (deleteError) throw deleteError
    for (const row of removed ?? []) say(`borrada    ${row.slug}`)
    say(`Fichas borradas: ${removed?.length ?? 0}`)
    return
  }

  const { data: existing, error } = await db
    .from(VENDORS_TABLE)
    .select('slug, created_by')
  if (error) throw error
  const taken = new Set((existing ?? []).flatMap((row) => [row.slug as string, row.created_by as string]))

  let added = 0
  for (const { vendor, sources } of SAMPLE_VENDORS) {
    // Never overwrite: the operator or the owner may have corrected it since.
    if (taken.has(vendor.slug) || taken.has(sampleVendorKey(vendor.slug))) {
      say(`ya existe  ${vendor.slug}`)
      continue
    }
    const parsed = parseCreateVendor({ ...vendor, isUnclaimed: true })
    if (!parsed.success) throw new Error(`${vendor.slug}: ${parsed.error.issues[0]?.message}`)
    const { error: insertError } = await db.from(VENDORS_TABLE).insert({
      ...publicCardToInsert({ ...parsed.data, userId: sampleVendorKey(vendor.slug) }),
      data_sources: sources,
    })
    if (insertError) throw insertError
    added += 1
    say(`agregada   ${vendor.slug}`)
  }
  say(`Fichas agregadas: ${added}`)
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : (err as { message?: string })?.message
  process.stderr.write(`${message ?? 'El seed falló'}\n`)
  process.exit(1)
})
