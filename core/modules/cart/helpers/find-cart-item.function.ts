import CartItem from '../types/CartItem'
import productsEquals from './productsEquals'

export function findCartItem (cartItems: CartItem[], item: CartItem): CartItem | undefined {
  return cartItems.find((cartItem) =>
    productsEquals(cartItem, item) || (cartItem.server_item_id && cartItem.server_item_id === item.server_item_id)
  )
}
