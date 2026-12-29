import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { modulesForServices, moduleForPath } from '../lib/suite/modules'
import { validateCustomerForm } from '../lib/suite/customer-form'

describe('crm module', () => {
  it('Clientes comes from crm, not from booking', () => {
    assert.deepEqual(modulesForServices(['landing', 'booking']), ['sitio', 'reservas'])
    assert.deepEqual(modulesForServices(['landing', 'crm']), ['sitio', 'clientes'])
    assert.equal(moduleForPath('/app/clientes')?.service, 'crm')
  })

  it('validates the new customer form in plain words', () => {
    const empty = { name: '', phone: '', email: '', notes: '' }
    assert.deepEqual(validateCustomerForm({ ...empty, name: 'Ana' }), {})
    assert.equal(validateCustomerForm(empty).name, 'Escribe el nombre del cliente.')
    assert.ok(validateCustomerForm({ ...empty, name: 'Ana', phone: '9876' }).phone)
    assert.ok(validateCustomerForm({ ...empty, name: 'Ana', email: 'ana@' }).email)
    assert.ok(validateCustomerForm({ ...empty, name: 'Ana', notes: 'x'.repeat(1001) }).notes)
    assert.deepEqual(
      validateCustomerForm({ name: 'Ana', phone: '9876-1004', email: 'ana@example.com', notes: 'Prefiere WhatsApp' }),
      {}
    )
  })
})
