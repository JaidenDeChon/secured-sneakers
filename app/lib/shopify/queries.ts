// GraphQL documents for the Shopify Storefront API.
// The mock data source returns data in exactly these shapes, so pointing the
// app at a real store only changes where the data comes from.

const MONEY = 'amount currencyCode'

export const PRODUCT_FIELDS = /* GraphQL */ `
  fragment ProductFields on Product {
    id
    handle
    title
    vendor
    productType
    description
    tags
    availableForSale
    priceRange {
      minVariantPrice { ${MONEY} }
      maxVariantPrice { ${MONEY} }
    }
    featuredImage { url altText width height }
    images(first: 8) { edges { node { url altText width height } } }
    options { name optionValues { name } }
    variants(first: 60) {
      edges {
        node {
          id
          title
          availableForSale
          quantityAvailable
          price { ${MONEY} }
          compareAtPrice { ${MONEY} }
          selectedOptions { name value }
        }
      }
    }
    collections(first: 10) { edges { node { handle } } }
  }
`

export const CART_FIELDS = /* GraphQL */ `
  fragment CartFields on Cart {
    id
    checkoutUrl
    totalQuantity
    cost {
      subtotalAmount { ${MONEY} }
      totalAmount { ${MONEY} }
    }
    lines(first: 100) {
      edges {
        node {
          id
          quantity
          cost { totalAmount { ${MONEY} } }
          merchandise {
            ... on ProductVariant {
              id
              title
              quantityAvailable
              selectedOptions { name value }
              price { ${MONEY} }
              image { url altText }
              product { handle title vendor }
            }
          }
        }
      }
    }
  }
`

export const COLLECTIONS_QUERY = /* GraphQL */ `
  query Collections {
    collections(first: 50) { edges { node { id handle title description } } }
  }
`

export const COLLECTION_QUERY = /* GraphQL */ `
  query Collection($handle: String!) {
    collection(handle: $handle) { id handle title description }
  }
`

export const PRODUCTS_QUERY = /* GraphQL */ `
  ${PRODUCT_FIELDS}
  query Products($first: Int!) {
    products(first: $first, sortKey: CREATED_AT, reverse: true) {
      edges { node { ...ProductFields } }
    }
  }
`

export const COLLECTION_PRODUCTS_QUERY = /* GraphQL */ `
  ${PRODUCT_FIELDS}
  query CollectionProducts($handle: String!, $first: Int!) {
    collection(handle: $handle) {
      products(first: $first, sortKey: CREATED, reverse: true) {
        edges { node { ...ProductFields } }
      }
    }
  }
`

export const PRODUCT_QUERY = /* GraphQL */ `
  ${PRODUCT_FIELDS}
  query Product($handle: String!) {
    product(handle: $handle) { ...ProductFields }
  }
`

export const CART_QUERY = /* GraphQL */ `
  ${CART_FIELDS}
  query Cart($cartId: ID!) {
    cart(id: $cartId) { ...CartFields }
  }
`

const cartMutation = (name: string, args: string, call: string) => /* GraphQL */ `
  ${CART_FIELDS}
  mutation ${name}(${args}) {
    ${call} {
      cart { ...CartFields }
      userErrors { field message }
    }
  }
`

export const CART_CREATE = cartMutation(
  'CartCreate',
  '$lines: [CartLineInput!]!',
  'cartCreate(input: { lines: $lines })',
)
export const CART_LINES_ADD = cartMutation(
  'CartLinesAdd',
  '$cartId: ID!, $lines: [CartLineInput!]!',
  'cartLinesAdd(cartId: $cartId, lines: $lines)',
)
export const CART_LINES_UPDATE = cartMutation(
  'CartLinesUpdate',
  '$cartId: ID!, $lines: [CartLineUpdateInput!]!',
  'cartLinesUpdate(cartId: $cartId, lines: $lines)',
)
export const CART_LINES_REMOVE = cartMutation(
  'CartLinesRemove',
  '$cartId: ID!, $lineIds: [ID!]!',
  'cartLinesRemove(cartId: $cartId, lineIds: $lineIds)',
)
