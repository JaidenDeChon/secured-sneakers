// Types for the storefront, shaped after the Shopify Storefront API.
// "Raw" types are what the GraphQL API returns (with edges/node connections);
// the plain types are what the app uses after normalize.ts flattens them.

export interface Money {
  amount: string
  currencyCode: string
}

export interface ShopImage {
  url: string
  altText: string | null
  width?: number | null
  height?: number | null
}

export interface SelectedOption {
  name: string
  value: string
}

export interface ProductVariant {
  id: string
  title: string
  availableForSale: boolean
  /** How many are left. Null when the storefront token can't read inventory. */
  quantityAvailable: number | null
  price: Money
  compareAtPrice: Money | null
  selectedOptions: SelectedOption[]
}

export interface ProductOption {
  name: string
  values: string[]
}

export interface Product {
  id: string
  handle: string
  title: string
  vendor: string
  productType: string
  description: string
  tags: string[]
  availableForSale: boolean
  priceRange: { minVariantPrice: Money, maxVariantPrice: Money }
  featuredImage: ShopImage | null
  images: ShopImage[]
  options: ProductOption[]
  variants: ProductVariant[]
  collectionHandles: string[]
}

export interface Collection {
  id: string
  handle: string
  title: string
  description: string
}

export interface CartLine {
  id: string
  quantity: number
  merchandise: {
    id: string
    title: string
    quantityAvailable: number | null
    selectedOptions: SelectedOption[]
    price: Money
    image: ShopImage | null
    product: { handle: string, title: string, vendor: string }
  }
  cost: { totalAmount: Money }
}

export interface Cart {
  id: string
  checkoutUrl: string
  totalQuantity: number
  lines: CartLine[]
  cost: { subtotalAmount: Money, totalAmount: Money }
}

// ---- Raw Storefront API shapes ----

export interface Connection<T> {
  edges: { node: T }[]
}

export interface RawProduct extends Omit<Product, 'images' | 'variants' | 'options' | 'collectionHandles'> {
  images: Connection<ShopImage>
  options: { name: string, optionValues: { name: string }[] }[]
  variants: Connection<ProductVariant>
  collections: Connection<{ handle: string }>
}

export interface RawCartLine extends Omit<CartLine, 'merchandise'> {
  merchandise: CartLine['merchandise']
}

export interface RawCart extends Omit<Cart, 'lines'> {
  lines: Connection<RawCartLine>
}

export interface UserError {
  field: string[] | null
  message: string
}

// ---- The interface every data source implements ----

export type ProductSort = 'featured' | 'newest' | 'price-asc' | 'price-desc'

export interface CommerceApi {
  /** True when running on the bundled sample catalog instead of a real store. */
  readonly isMock: boolean
  getCollections(): Promise<Collection[]>
  getCollection(handle: string): Promise<Collection | null>
  /** Products in a collection, or every product for the handle "all". */
  getProducts(collectionHandle?: string): Promise<Product[]>
  getProduct(handle: string): Promise<Product | null>
  getCart(cartId: string): Promise<Cart | null>
  createCart(lines: { merchandiseId: string, quantity: number }[]): Promise<Cart>
  addLines(cartId: string, lines: { merchandiseId: string, quantity: number }[]): Promise<Cart>
  updateLines(cartId: string, lines: { id: string, quantity: number }[]): Promise<Cart>
  removeLines(cartId: string, lineIds: string[]): Promise<Cart>
}
