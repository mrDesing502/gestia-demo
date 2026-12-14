import { describe, expect, it } from 'vitest'
import { byText, includesTerm, newestFirst, run, slicePage } from './query'

describe('query helpers', () => {
  it('includesTerm ignora mayúsculas y acepta texto vacío', () => {
    expect(includesTerm('ARR', 'Arroz blanco', null)).toBe(true)
    expect(includesTerm('zzz', 'Arroz', undefined)).toBe(false)
    expect(includesTerm('  ', 'cualquiera')).toBe(true)
  })

  it('byText ordena en español sin distinguir mayúsculas', () => {
    expect(['b', 'C', 'a'].toSorted(byText)).toEqual(['a', 'b', 'C'])
  })

  it('newestFirst pone primero la fecha más reciente', () => {
    expect(['2026-01-01', '2026-03-01', '2026-02-01'].toSorted(newestFirst)).toEqual(['2026-03-01', '2026-02-01', '2026-01-01'])
  })

  it('slicePage recorta una página y run devuelve el resultado', async () => {
    expect(slicePage([1, 2, 3, 4, 5], 2, 2)).toEqual([3, 4])
    await expect(run(() => 7)).resolves.toBe(7)
  })
})
