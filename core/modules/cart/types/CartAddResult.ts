import type * as notifications from '../helpers/notifications'
import SavedCartItem from './SavedCartItem'

export default interface CartAddResult {
  clientNotifications: ReturnType<
    typeof notifications.productAddedToCart | typeof notifications.unsafeQuantity |
    typeof notifications.outOfStock | typeof notifications.createNotification
  >[],
  // The last saved item, if any product was added.
  savedItem?: SavedCartItem
}
