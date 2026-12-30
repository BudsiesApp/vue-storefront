
import { ActionTree } from 'vuex'
import RootState from '@vue-storefront/core/types/RootState'
import CartState from '@vue-storefront/core/modules/cart/types/CartState'
import connectActions from './connectActions'
import couponActions from './couponActions'
import itemActions from './itemActions'
import methodsActions from './methodsActions'
import productActions from './productActions'
import quantityActions from './quantityActions'
import pullActions from './pullActions'
import totalsActions from './totalsActions'

const actions: ActionTree<CartState, RootState> = {
  ...connectActions,
  ...itemActions,
  ...couponActions,
  ...methodsActions,
  ...productActions,
  ...quantityActions,
  ...pullActions,
  ...totalsActions
}

export default actions
