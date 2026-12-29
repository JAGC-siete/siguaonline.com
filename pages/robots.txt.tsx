import type { GetServerSideProps } from 'next'
import { webycitasRobots } from '../lib/magnet/home-seo'

/** /robots.txt of the Webycitas host. The directory and client domains answer theirs in middleware. */
export default function RobotsTxt() {
  return null
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8')
  res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=86400')
  res.end(webycitasRobots())
  return { props: {} }
}
