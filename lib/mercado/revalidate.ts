import type { NextApiResponse } from 'next'
import { hasCategoryPage, isVendorCategory } from './categories'
import { SIGUA_PAGES_PREFIX, mercadoCategoryPath, mercadoHomePath, mercadoVendorPath } from './paths'

/**
 * res.revalidate goes straight to the page server and skips middleware.ts, so it needs the
 * internal path. The public "/" would refresh the Webycitas home, not the directory's.
 */
function pagePath(publicPath: string): string {
  return publicPath === mercadoHomePath() ? SIGUA_PAGES_PREFIX : `${SIGUA_PAGES_PREFIX}${publicPath}`
}

/**
 * Rebuilds the public pages an operator change touches: the home plus each listing and its
 * category. After a rename or a category change, pass the listing as it was before too.
 */
export async function revalidateMercadoPages(
  res: NextApiResponse,
  vendors: { slug: string; category: string }[] = []
): Promise<void> {
  const paths = new Set([mercadoHomePath()])
  for (const { slug, category } of vendors) {
    paths.add(mercadoVendorPath(slug))
    if (isVendorCategory(category) && hasCategoryPage(category)) paths.add(mercadoCategoryPath(category))
  }

  for (const path of paths) {
    try {
      await res.revalidate(pagePath(path))
    } catch (err) {
      console.error(`[mercado/revalidate] failed for ${path}:`, err)
    }
  }
}
