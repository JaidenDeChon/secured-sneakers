import type { Cart, Connection, Product, RawCart, RawProduct } from './types'

export function nodes<T>(connection: Connection<T> | null | undefined): T[] {
  return connection?.edges.map(edge => edge.node) ?? []
}

export function normalizeProduct(raw: RawProduct): Product {
  const { images, options, variants, collections, ...rest } = raw
  return {
    ...rest,
    images: nodes(images),
    options: options.map(o => ({ name: o.name, values: o.optionValues.map(v => v.name) })),
    variants: nodes(variants),
    collectionHandles: nodes(collections).map(c => c.handle),
  }
}

export function normalizeCart(raw: RawCart): Cart {
  return { ...raw, lines: nodes(raw.lines) }
}
