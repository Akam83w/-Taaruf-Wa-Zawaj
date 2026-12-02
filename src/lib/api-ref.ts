type ApiNode = { readonly [key: string]: ApiNode | string }
function createApiRef(path: string[] = []): ApiNode {
  return new Proxy(Object.create(null), {
    get(_target, property) {
      if (typeof property !== 'string') return undefined
      const next = [...path, property]
      return new Proxy(Object.create(null), {
        get(_nested, child) {
          if (typeof child !== 'string') return undefined
          return [...next, child].join('.')
        },
      })
    },
  }) as ApiNode
}
export const api = createApiRef() as any
