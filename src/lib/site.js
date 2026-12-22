// Shared brand and content. Used by the React app and by scripts/build-seo.mjs.
// Keep this file free of import.meta and browser-only APIs.
export const SHOP_NAME = 'Shopping Bag'
export const SHOP_TAGLINE =
  'Everyday fashion and accessories for women, men, kids and more. Order directly on WhatsApp.'

export const HOME_FAQ = [
  {
    q: 'How do I order from Shopping Bag?',
    a: 'Open a product, click Buy Now, enter your name, mobile number, full address and pincode, then send the order. The order is saved and opens in WhatsApp with all the product details.',
  },
  {
    q: 'How do I pay?',
    a: 'Payment and delivery are confirmed with our team on WhatsApp after you send your order.',
  },
  {
    q: 'Do you deliver to my area?',
    a: 'We check your pincode before dispatch. If we do not deliver to your pincode yet, the order form tells you before the order is saved.',
  },
  {
    q: 'How do I know if an item is in stock?',
    a: 'Every product page shows whether the item is in stock. Stock updates as orders are placed, so popular items can sell out.',
  },
  {
    q: 'Where can I find the size of a product?',
    a: 'The size is listed on every product page and in the order message sent to WhatsApp.',
  },
]

export function productFaq(p) {
  const price = '₹' + Number(p.price || 0).toLocaleString('en-IN')
  return [
    { q: `How much does ${p.name} cost?`, a: `${p.name} costs ${price}.` },
    {
      q: `Is ${p.name} in stock?`,
      a: p.stock > 0 ? `Yes, ${p.name} is in stock right now.` : `No, ${p.name} is currently sold out.`,
    },
    {
      q: `What size is ${p.name}?`,
      a: p.size
        ? `${p.name} is available in size ${p.size}.`
        : `Size details for ${p.name} are shared on WhatsApp when you order.`,
    },
    {
      q: `How do I order ${p.name}?`,
      a: `Click Buy Now, enter your delivery details, and send the order. It opens in WhatsApp with product ID ${p.id}.`,
    },
  ]
}
