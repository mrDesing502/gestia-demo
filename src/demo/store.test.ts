import { beforeEach, describe, expect, it } from 'vitest'
import { clearRole, getRole, getSession, resetSessionCache, setRole } from './session'
import { configureLatency, getDb, latency, reload, reset, STORE_KEY, STORE_VERSION, storage, takeLoadNotice, transact } from './store'
import { setup } from './test-helpers'

beforeEach(() => {
  setup('owner')
})

describe('store', () => {
  it('guarda en localStorage con clave versionada y recupera lo guardado', () => {
    expect(STORE_KEY).toBe('gestia-demo:v1')
    const raw = storage().getItem(STORE_KEY)
    expect(raw).not.toBeNull()
    expect(JSON.parse(raw as string).version).toBe(STORE_VERSION)

    const orgId = getDb().organizations[0].id
    transact((db) => {
      db.organizations[0].name = 'Cambiado'
    })
    reload() // fuerza a leer del almacenamiento
    expect(getDb().organizations[0].name).toBe('Cambiado')
    expect(getDb().organizations[0].id).toBe(orgId)
    expect(takeLoadNotice()).toBeNull()
  })

  it('reset() resiembra y borra los cambios', () => {
    transact((db) => {
      db.organizations[0].name = 'Cambiado'
    })
    reset()
    expect(getDb().organizations[0].name).toBe('Distribuidora Andina')
  })

  it('resiembra solo si el JSON está corrupto', () => {
    storage().setItem(STORE_KEY, '{esto no es json')
    reload()
    expect(getDb().organizations[0].name).toBe('Distribuidora Andina')
    expect(takeLoadNotice()).toBe('corrupt')
    expect(takeLoadNotice()).toBeNull()
    expect(JSON.parse(storage().getItem(STORE_KEY) as string).version).toBe(STORE_VERSION)
  })

  it('resiembra si faltan tablas o el formato no es el esperado', () => {
    storage().setItem(STORE_KEY, JSON.stringify({ version: STORE_VERSION, db: { organizations: [] } }))
    reload()
    expect(getDb().sales.length).toBeGreaterThan(0)
    expect(takeLoadNotice()).toBe('corrupt')
  })

  it('resiembra si cambió la versión del esquema', () => {
    const saved = JSON.parse(storage().getItem(STORE_KEY) as string)
    storage().setItem(STORE_KEY, JSON.stringify({ ...saved, version: STORE_VERSION + 1 }))
    reload()
    expect(takeLoadNotice()).toBe('version')
    expect(getDb().sales.length).toBeGreaterThan(0)
  })

  it('transact deshace todo si hay un error', () => {
    const before = getDb().sales.length
    expect(() =>
      transact((db) => {
        db.sales.pop()
        throw new Error('falla')
      }),
    ).toThrow('falla')
    expect(getDb().sales).toHaveLength(before)
  })

  it('los ids nuevos son uuid distintos', () => {
    const ids = new Set(getDb().products.map((p) => p.id))
    expect(ids.size).toBe(getDb().products.length)
    expect([...ids][0]).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('la latencia se puede desactivar y dura entre 150 y 300 ms', async () => {
    configureLatency({ enabled: false })
    const t0 = performance.now()
    await latency()
    expect(performance.now() - t0).toBeLessThan(50)

    configureLatency({ enabled: true })
    const t1 = performance.now()
    await latency()
    const ms = performance.now() - t1
    expect(ms).toBeGreaterThanOrEqual(145)
    expect(ms).toBeLessThan(400)
    configureLatency({ enabled: false })
  })
})

describe('session', () => {
  it('guarda el rol y lo expone con su miembro ficticio', () => {
    setRole('admin')
    resetSessionCache()
    expect(getRole()).toBe('admin')
    const s = getSession()
    expect(s.role).toBe('admin')
    expect(s.member?.role).toBe('admin')
    expect(s.member?.profile?.full_name).toBeTruthy()
    expect(s.orgId).toBe(getDb().organizations[0].id)
  })

  it('sin rol elegido no hay miembro', () => {
    clearRole()
    expect(getRole()).toBeNull()
    expect(getSession().member).toBeNull()
  })

  it('reset() de datos conserva el rol elegido', () => {
    setRole('staff')
    reset()
    expect(getRole()).toBe('staff')
  })
})
