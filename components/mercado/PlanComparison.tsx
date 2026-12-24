/** Básico frente a Destacado. Los textos viven en inscription-schema: solo lo que el sitio hace hoy. */

import {
  MERCADO_PLAN_FEATURES,
  MERCADO_PLAN_PAYMENT_NOTE,
  MERCADO_PRESENCE_PLAN_COPY,
  MERCADO_PRESENCE_PLANS,
} from '../../lib/mercado/inscription-schema'

const planCellClass = 'w-[4.75rem] px-1 py-3 text-center align-top sm:w-32'

export default function PlanComparison() {
  return (
    <div>
      <table className="w-full table-fixed border-collapse text-sm text-stone-900">
        <caption className="sr-only">Qué incluye el plan Básico y qué incluye el Destacado</caption>
        <thead>
          <tr className="border-b border-stone-300">
            <th scope="col" className="py-3 pr-2 text-left align-bottom font-bold">
              Qué incluye
            </th>
            {MERCADO_PRESENCE_PLANS.map((plan) => (
              <th key={plan} scope="col" className={`${planCellClass} font-extrabold`}>
                {MERCADO_PRESENCE_PLAN_COPY[plan].title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {MERCADO_PLAN_FEATURES.map((feature) => (
            <tr key={feature.text} className="border-b border-stone-200">
              <th scope="row" className="py-3 pr-2 text-left align-top font-normal leading-snug">
                {feature.text}
              </th>
              {MERCADO_PRESENCE_PLANS.map((plan) => (
                <td
                  key={plan}
                  className={`${planCellClass} ${feature[plan] ? 'font-bold' : 'text-stone-600'}`}
                >
                  {feature[plan] ? 'Sí' : 'No'}
                </td>
              ))}
            </tr>
          ))}
          <tr>
            <th scope="row" className="py-3 pr-2 text-left align-top font-normal">
              Precio
            </th>
            {MERCADO_PRESENCE_PLANS.map((plan) => (
              <td key={plan} className={`${planCellClass} font-bold`}>
                {MERCADO_PRESENCE_PLAN_COPY[plan].price}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <p className="mt-2 text-sm leading-relaxed text-stone-700">{MERCADO_PLAN_PAYMENT_NOTE}</p>
    </div>
  )
}
