/** Error de las reglas de negocio. El mensaje es el que muestra la app (mismos textos que el servicio real). */
export class DemoError extends Error {
  code?: string
  constructor(message: string, code?: string) {
    super(message)
    this.name = 'DemoError'
    this.code = code
  }
}

/** Atajo: `fail('texto')` lanza un DemoError; devuelve `never` para que TypeScript entienda el flujo. */
export function fail(message: string, code?: string): never {
  throw new DemoError(message, code)
}

/** Error de clave duplicada (código 23505, el que ya reconoce `isUniqueViolation`). */
export function uniqueViolation(constraint: string): never {
  throw new DemoError(`duplicate key value violates unique constraint "${constraint}"`, '23505')
}
