import type * as notifications from '../helpers/notifications'
import SavedCartItem from './SavedCartItem'

export default interface CartAddResult {
  clientNotifications: ReturnType<
    typeof notifications.productAddedToCart | typeof notifications.unsafeQuantity |
    typeof notifications.outOfStock | typeof notifications.createNotification
  >[],
  // Missing when the product was not added
  savedItem?: SavedCartItem
}
