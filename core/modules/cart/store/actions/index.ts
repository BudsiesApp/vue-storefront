
import { ActionTree } from 'vuex'
import RootState from '@vue-storefront/core/types/RootState'
import CartState from '@vue-storefront/core/modules/cart/types/CartState'
import connectActions from './connectActions'
import couponActions from './couponActions'
import itemActions from './itemActions'
import methodsActions from './methodsActions'
import productActions from './productActions'
import quantityActions from './quantityActions'
import readActions from './readActions'
import sharedCartActions from './sharedCartActions'
import synchronizeActions from './synchronizeActions'
import totalsActions from './totalsActions'
import writeActions from './writeActions'

const actions: ActionTree<CartState, RootState> = {
  ...connectActions,
  ...itemActions,
  ...couponActions,
  ...methodsActions,
  ...productActions,
  ...quantityActions,
  ...readActions,
  ...sharedCartActions,
  ...synchronizeActions,
  ...totalsActions,
  ...writeActions
}

export default actions
