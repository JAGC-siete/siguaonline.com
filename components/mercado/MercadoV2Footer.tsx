import { MERCADO_SEO, SAN_PABLO_MARKET } from '../../lib/mercado/home'
import { MERCADO_V2_AREAS, MERCADO_V2_COPY } from '../../lib/mercado/v2'
import { mercadoHomePath, mercadoInscriptionPath, mercadoV2HomePath } from '../../lib/mercado/paths'
import { PRIVACY_PUBLIC_PATH, TERMS_PUBLIC_PATH } from '../../lib/marketing/legal-paths'
import { v2 } from './mv2'

export default function MercadoV2Footer() {
  return (
    <footer className={v2.footer}>
      <div className={v2.footerGrid}>
        <section>
          <h2 className={v2.footerHeading}>{MERCADO_SEO.shortName}</h2>
          <ul className={v2.footerList}>
            <li>
              <a href={mercadoHomePath()}>{MERCADO_V2_COPY.cityCta}</a>
            </li>
            <li>
              <a href={mercadoInscriptionPath()}>{MERCADO_V2_COPY.stallCta}</a>
            </li>
          </ul>
        </section>

        <section>
          <h2 className={v2.footerHeading}>Áreas del mercado</h2>
          <ul className={v2.footerCats}>
            {MERCADO_V2_AREAS.map((area) => (
              <li key={area.id}>
                <a href={`${mercadoV2HomePath()}#${area.id}`}>{area.title}</a>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className={v2.footerHeading}>Tu visita</h2>
          <ul className={v2.footerList}>
            <li>
              <a href={`${mercadoV2HomePath()}#beneficios`}>Por qué venir</a>
            </li>
            <li>
              <a href={`${mercadoV2HomePath()}#encontraras`}>Lo que encontrarás</a>
            </li>
            <li>
              <a href={`${mercadoV2HomePath()}#horarios`}>Horario</a>
            </li>
            <li>
              <a href={`${mercadoV2HomePath()}#visita`}>Cómo llegar</a>
            </li>
          </ul>
        </section>
      </div>

      <div className={v2.footerTrust}>
        <p>
          Página del {SAN_PABLO_MARKET.name} en {MERCADO_SEO.shortName}, el directorio de negocios
          de {MERCADO_SEO.city}. La compra se hace en cada puesto del mercado.
        </p>
        <p className={v2.footerLegal}>
          <a href={PRIVACY_PUBLIC_PATH}>Política de privacidad</a>
          <span aria-hidden> · </span>
          <a href={TERMS_PUBLIC_PATH}>Términos de servicio</a>
        </p>
        <p className={v2.footerMuted}>
          {MERCADO_SEO.shortName}, {MERCADO_SEO.city}, {MERCADO_SEO.region}, Honduras.
        </p>
      </div>
    </footer>
  )
}
