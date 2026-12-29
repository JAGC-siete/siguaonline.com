import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Input } from '../ui/input'
import { opsFetch } from '../../lib/auth/client-session'
import { MERCADO_SITE_SEARCH_API_PATH, mercadoAdminNewFromSitePath } from '../../lib/mercado/paths'
import type { SiteSearchResult } from '../../lib/mercado/site-listing'

const SEARCH_DELAY_MS = 250

/** "Nueva ficha" from a Webycitas client's page: only published pages that have no listing yet. */
export default function SiteSearch() {
  const [query, setQuery] = useState('')
  const [sites, setSites] = useState<SiteSearchResult[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const res = await opsFetch(`${MERCADO_SITE_SEARCH_API_PATH}?q=${encodeURIComponent(query)}`, {
          credentials: 'include',
        })
        const body = (await res.json().catch(() => ({}))) as { sites?: SiteSearchResult[]; error?: string }
        if (!res.ok) throw new Error(body.error || 'No se pudieron buscar las páginas.')
        if (!cancelled) {
          setSites(body.sites ?? [])
          setError(null)
        }
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'No se pudieron buscar las páginas.')
      }
    }, SEARCH_DELAY_MS)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [query])

  return (
    <section aria-labelledby="site-search-title" className="space-y-3 rounded-xl border border-white/10 bg-white/5 p-4">
      <div>
        <h2 id="site-search-title" className="text-sm font-semibold text-white">
          ¿Ya es cliente de Webycitas?
        </h2>
        <p className="text-xs text-white/60">Busca su página y llenamos la ficha con sus datos.</p>
      </div>
      <label htmlFor="site-search" className="sr-only">
        Nombre de la página
      </label>
      <Input
        id="site-search"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Nombre del negocio"
        autoComplete="off"
        maxLength={60}
      />
      {error ? (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      ) : null}
      {sites && sites.length === 0 && !error ? (
        <p className="text-sm text-white/60">
          {query.trim() ? 'Ninguna página publicada sin ficha tiene ese nombre.' : 'Todas las páginas publicadas ya tienen ficha.'}
        </p>
      ) : null}
      {sites && sites.length > 0 ? (
        <ul className="divide-y divide-white/10 rounded-lg border border-white/10">
          {sites.map((site) => (
            <li key={site.id}>
              <Link
                href={mercadoAdminNewFromSitePath(site.id)}
                className="flex items-center justify-between gap-3 px-3 py-3 text-sm text-white hover:bg-white/5"
              >
                <span className="font-medium">{site.title}</span>
                <span className="shrink-0 text-amber-200">Usar sus datos</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
