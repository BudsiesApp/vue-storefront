import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus'
import { router } from '@vue-storefront/core/app';
import i18n from '@vue-storefront/i18n'
import config from 'config'
import VueOfflineMixin from 'vue-offline/mixin'
import throttle from 'lodash-es/throttle'
import { mapGetters } from 'vuex'
import { StorageManager } from '@vue-storefront/core/lib/storage-manager'
import Composite from '@vue-storefront/core/mixins/composite'
import { currentStoreView, localizedRoute } from '@vue-storefront/core/lib/multistore'
import { isServer } from '@vue-storefront/core/helpers'
import { setServerRedirect } from '@vue-storefront/core/request-services'
import { Logger } from '@vue-storefront/core/lib/logger'
import { CHECKOUT_UPDATE_SUCCESS_ORDER_DATA_MUTATION } from '@vue-storefront/core/modules/checkout';
import {
  CHECKOUT_SET_IS_BILLING_STEP_AHEAD
} from '@vue-storefront/core/modules/checkout/store/checkout/mutation-types';
import { requirePaymentTotals } from '@vue-storefront/core/modules/checkout/helpers/require-payment-totals';

export default {
  name: 'Checkout',
  mixins: [Composite, VueOfflineMixin],
  data () {
    return {
      stockCheckCompleted: false,
      stockCheckOK: false,
      activeSection: {
        personalDetails: true,
        shipping: false,
        payment: false,
        orderReview: false
      },
      order: {},
      personalDetails: {},
      shipping: {},
      payment: {},
      orderReview: {},
      cartSummary: {},
      validationResults: {
        personalDetails: { $invalid: true },
        shipping: { $invalid: true },
        payment: { $invalid: true }
      },
      focusedField: null,
      checkoutEntry: null,
      checkoutEntryActive: false,
      // An earlier step that checkout is going back to.
      sectionToReach: null
    }
  },
  computed: {
    ...mapGetters({
      isVirtualCart: 'cart/isVirtualCart',
      successOrderData: 'checkout/getSuccessOrderData'
    })
  },
  beforeMount () {
    if (this.successOrderData) {
      return;
    }

    // A reload of the success URL has no in-memory order. Run entry so an empty cart
    // still redirects, but stop an ordinary entry if it transitions to success.
    const startedOnSuccess = this.isSuccess
    const isEntryActive = () => this.checkoutEntryActive && !this.successOrderData && (startedOnSuccess || !this.isSuccess)
    this.activateSection('personalDetails', { replaceHistoryEntry: true })
    EventBus.$emit('checkout-after-load')
    this.$store.dispatch('checkout/setModifiedAt', Date.now())
    // TODO: Use one event with name as apram
    EventBus.$on('cart-after-update', this.onCartAfterUpdate)
    EventBus.$on('cart-after-delete', this.onCartAfterUpdate)
    EventBus.$on('checkout-after-personalDetails', this.onAfterPersonalDetails)
    EventBus.$on('checkout-after-shippingDetails', this.onAfterShippingDetails)
    EventBus.$on('checkout-after-paymentDetails', this.onAfterPaymentDetails)
    EventBus.$on('checkout-after-cartSummary', this.onAfterCartSummary)
    EventBus.$on('checkout-before-placeOrder', this.onBeforePlaceOrder)
    EventBus.$on('checkout-do-placeOrder', this.onDoPlaceOrder)
    EventBus.$on('checkout-before-edit', this.onBeforeEdit)
    EventBus.$on('order-after-placed', this.onAfterPlaceOrder)
    EventBus.$on('checkout-before-shippingMethods', this.onBeforeShippingMethods)
    EventBus.$on('checkout-after-shippingMethodChanged', this.onAfterShippingMethodChanged)
    EventBus.$on('checkout-after-validationError', this.focusField)
    EventBus.$on('checkout-after-paymentMethodChanged', this.onPaymentMethodChanged)

    this.checkoutEntryActive = true
    // Tracked as a cart connection, so that waiting for an idle cart also waits for the requests sent on entry.
    this.checkoutEntry = this.$store.dispatch('cart/trackConnection', entryConnection => Promise.resolve().then(async () => {
      if (!isEntryActive()) return
      const isQuantitySaved = await this.$store.dispatch('cart/flushPendingQuantities', { skipTotalsUpdate: true })
      let isRefreshNeeded = false

      // A saved quantity and an applied coupon leave their totals refresh to this entry, also when it ends early
      try {
        if (!isEntryActive()) return
        isRefreshNeeded = await this.$store.dispatch('cart/applyPendingCouponAtCheckout', entryConnection)
        if (!isEntryActive()) return

        if (this.$store.state.cart.cartItems.length === 0) {
          this.checkoutEntryActive = false
          this.notifyEmptyCart()
          this.$router.push(this.localizedRoute('/'))
          return
        }

        this.checkCheckoutStock()
        const storeView = currentStoreView()
        const shippingCountry = this.$store.state.checkout.shippingDetails.country || storeView.i18n.defaultCountry
        const paymentCountry = this.$store.state.checkout.paymentDetails.country || storeView.i18n.defaultCountry

        await this.$store.dispatch('checkout/updatePaymentDetails', { country: paymentCountry });
        if (!isEntryActive()) return

        EventBus.$emit('checkout-before-shippingMethods', shippingCountry, { entry: true })
        isRefreshNeeded = true
      } finally {
        if (isQuantitySaved || isRefreshNeeded) {
          // The save alone is enough while the shipping methods are loaded.
          const isLookupNeeded = !this.$store.getters['cart/isVirtualCart'] &&
            !this.$store.getters['checkout/getShippingMethods'].some(method => method.is_server_method)
          const refreshAction = isLookupNeeded || !this.$store.getters['cart/canSyncTotals'] ? 'syncTotals' : 'fetchTotals'

          if (isQuantitySaved) await this.$store.dispatch('cart/refreshAfterChange', { refreshAction })
          else await this.$store.dispatch(`cart/${refreshAction}`, { forceServerSync: true })
        }
      }
    }));
    this.checkoutEntry.catch(error => Logger.error(error, 'checkout')())
  },
  beforeDestroy () {
    this.checkoutEntryActive = false
    this.$store.commit(`checkout/${CHECKOUT_SET_IS_BILLING_STEP_AHEAD}`, false)
    this.$store.dispatch('checkout/setModifiedAt', 0) // exit checkout
    EventBus.$off('cart-after-update', this.onCartAfterUpdate)
    EventBus.$off('cart-after-delete', this.onCartAfterUpdate)
    EventBus.$off('checkout-after-personalDetails', this.onAfterPersonalDetails)
    EventBus.$off('checkout-after-shippingDetails', this.onAfterShippingDetails)
    EventBus.$off('checkout-after-paymentDetails', this.onAfterPaymentDetails)
    EventBus.$off('checkout-after-cartSummary', this.onAfterCartSummary)
    EventBus.$off('checkout-before-placeOrder', this.onBeforePlaceOrder)
    EventBus.$off('checkout-do-placeOrder', this.onDoPlaceOrder)
    EventBus.$off('checkout-before-edit', this.onBeforeEdit)
    EventBus.$off('order-after-placed', this.onAfterPlaceOrder)
    EventBus.$off('checkout-before-shippingMethods', this.onBeforeShippingMethods)
    EventBus.$off('checkout-after-shippingMethodChanged', this.onAfterShippingMethodChanged)
    EventBus.$off('checkout-after-validationError', this.focusField)
    EventBus.$off('checkout-after-paymentMethodChanged', this.onPaymentMethodChanged)
  },
  watch: {
    '$route': 'activateHashSection',
    'OnlineOnly': 'onNetworkStatusCheck'
  },
  methods: {
    checkCheckoutStock () {
      this.stockCheckCompleted = false
      const checkPromises = []
      for (let product of this.$store.state.cart.cartItems) { // check the results of online stock check
        if (product.onlineStockCheckid) {
          checkPromises.push(new Promise((resolve, reject) => {
            StorageManager.get('syncTasks').getItem(product.onlineStockCheckid, (err, item) => {
              if (err || !item) {
                if (err) Logger.error(err)()
                resolve(null)
              } else {
                product.stock = item.result
                resolve(product)
              }
            })
          }))
        }
      }
      Promise.all(checkPromises).then((checkedProducts) => {
        this.stockCheckCompleted = true
        this.stockCheckOK = true
        for (let chp of checkedProducts) {
          if (chp && chp.stock) {
            if (!chp.stock.is_in_stock) {
              this.stockCheckOK = false
              chp.errors.stock = i18n.t('Out of stock!')
              this.notifyOutStock(chp)
            }
          }
        }
      })
    },
    onCartAfterUpdate (payload) {
      if (this.$store.state.cart.cartItems.length === 0) {
        this.notifyEmptyCart()
        this.$router.push(this.localizedRoute('/'))
      }
    },
    async onAfterShippingMethodChanged () {
      await this.$store.dispatch('cart/fetchTotals')
    },
    async onBeforeShippingMethods (country, { entry = false } = {}) {
      this.$store.dispatch('checkout/updatePropValue', ['country', country])
      this.$forceUpdate()
      if (entry) return

      // Changes sent on entry have to be in the totals before the last lookup is judged.
      await this.$store.dispatch('cart/waitForConnections')
      if (!this.checkoutEntryActive || !this.activeSection.shipping) return
      if (!this.$store.getters['cart/isShippingMethodsLookupOutdated']) return
      try {
        await this.$store.dispatch('cart/syncTotals', { forceServerSync: true })
      } catch (error) {
        Logger.error(error, 'checkout')()
      }
    },
    onAfterPlaceOrder (payload) {
      this.$store.commit(CHECKOUT_UPDATE_SUCCESS_ORDER_DATA_MUTATION, payload);
      Logger.debug(payload.order)()
    },
    // A double click must not go back two steps too far.
    onBeforeEdit: throttle(function (section) {
      this.activateSection(section)
    }, 500, { trailing: false }),
    onBeforePlaceOrder (payload) {
    },
    onAfterCartSummary (receivedData) {
      this.cartSummary = receivedData
    },
    onDoPlaceOrder (additionalPayload) {
      if (this.$store.state.cart.cartItems.length === 0) {
        this.notifyEmptyCart()
        this.$router.push(this.localizedRoute('/'))
      } else {
        this.payment.paymentMethodAdditional = additionalPayload
        this.placeOrder()
      }
    },
    onAfterPaymentDetails (receivedData, validationResult) {
      this.payment = receivedData
      this.validationResults.payment = validationResult
      this.activateSection('orderReview')
      this.savePaymentDetails()
    },
    onPaymentMethodChanged (paymentData) {
      // Review's form can be a copy that differs from the submitted billing address, so only the method is taken.
      this.$store.dispatch('checkout/updatePaymentDetails', { paymentMethod: paymentData.paymentMethod })
    },
    onAfterShippingDetails (receivedData, validationResult) {
      this.shipping = receivedData
      this.validationResults.shipping = validationResult
      this.activateSection('payment')
      this.saveShippingDetails()

      const storeView = currentStoreView()
      storeView.tax.defaultCountry = this.shipping.country
    },
    onAfterPersonalDetails (receivedData, validationResult) {
      this.personalDetails = receivedData
      this.validationResults.personalDetails = validationResult

      if (this.isVirtualCart === true) {
        this.activateSection('payment')
      } else {
        this.activateSection('shipping')
      }
      this.savePersonalDetails()
      this.focusedField = null
    },
    onNetworkStatusCheck (isOnline) {
      // The notice promises that the order can be placed, which only Review can do without a connection.
      // Review stays the open step behind the order confirmation.
      if (this.activeSection.orderReview && !this.successOrderData) this.checkConnection(isOnline)
    },
    checkStocks () {
      let isValid = true
      for (let child of this.$children) {
        if (child.hasOwnProperty('$v')) {
          if (child.$v.$invalid) {
            // Check if child component is Personal Details.
            // If so, then ignore validation of account creation fields.
            if (child.$v.hasOwnProperty('personalDetails')) {
              if (child.$v.personalDetails.$invalid) {
                isValid = false
                break
              }
            } else {
              isValid = false
              break
            }
          }
        }
      }

      if (typeof navigator !== 'undefined' && navigator.onLine) {
        if (this.stockCheckCompleted) {
          if (!this.stockCheckOK) {
            isValid = false
            this.notifyNotAvailable()
          }
        } else {
          this.notifyStockCheck()
          isValid = false
        }
      }
      return isValid
    },
    getStepIndex (section) {
      return Object.keys(this.activeSection).indexOf(section)
    },
    getOpenStepIndex () {
      return Object.values(this.activeSection).indexOf(true)
    },
    // Only the button of a step opens the next one, so the history never opens a later step.
    activateHashSection () {
      if (isServer) return

      const urlStep = this.$route.hash.replace('#', '')
      const urlStepIndex = this.getStepIndex(urlStep)

      if (this.sectionToReach) {
        if (urlStepIndex === -1 || urlStepIndex > this.getStepIndex(this.sectionToReach)) {
          this.$router.go(-1)
        } else {
          this.activateSection(urlStep)
        }
      } else if (urlStep === '') {
        this.activateSection('personalDetails', { replaceHistoryEntry: true })
      } else if (urlStepIndex > this.getOpenStepIndex()) {
        this.$router.go(-1)
      } else if (urlStepIndex !== -1 && urlStepIndex < this.getOpenStepIndex()) {
        this.activateSection(urlStep)
      }
    },
    checkConnection (isOnline) {
      if (!isOnline) {
        this.notifyNoConnection()
      }
    },
    activateSection (sectionToActivate, { replaceHistoryEntry = false } = {}) {
      const hash = '#' + sectionToActivate
      // An earlier step is reached by going back, which keeps the history in step order.
      const isGoingBack = !isServer && !replaceHistoryEntry && this.$route.hash !== hash &&
        this.getStepIndex(sectionToActivate) < this.getOpenStepIndex()
      if (isGoingBack) {
        this.sectionToReach = sectionToActivate
        this.$router.go(-1)
        return
      }
      this.sectionToReach = null

      for (let section in this.activeSection) {
        this.activeSection[section] = false
      }
      this.activeSection[sectionToActivate] = true
      const isBillingStepAhead = sectionToActivate === 'personalDetails' || sectionToActivate === 'shipping'
      this.$store.commit(`checkout/${CHECKOUT_SET_IS_BILLING_STEP_AHEAD}`, isBillingStepAhead)

      if (isServer || this.$route.hash === hash) return

      const location = { path: this.$route.path, query: this.$route.query, hash }
      const onAbort = error => Logger.debug('Checkout section navigation skipped', 'checkout', error)()
      if (replaceHistoryEntry) {
        this.$router.replace(location, undefined, onAbort)
      } else {
        this.$router.push(location, undefined, onAbort)
      }
    },
    // This method checks if there exists a mapping of chosen payment method to one of Magento's payment methods.
    getPaymentMethod () {
      let paymentMethod = this.$store.getters['checkout/getPaymentDetails'].paymentMethod
      if (config.orders.payment_methods_mapping.hasOwnProperty(paymentMethod)) {
        paymentMethod = config.orders.payment_methods_mapping[paymentMethod]
      }
      return paymentMethod
    },
    prepareOrder () {
      const platformTotals = requirePaymentTotals(this.$store)
      if (!platformTotals) return

      this.order = {
        user_id: this.$store.state.user.current ? this.$store.state.user.current.id.toString() : '',
        cart_id: this.$store.state.cart.cartServerToken ? this.$store.state.cart.cartServerToken.toString() : '',
        products: this.$store.state.cart.cartItems,
        addressInformation: {
          billingAddress: {
            region: this.payment.state,
            region_id: this.payment.region_id ? this.payment.region_id : null,
            country_id: this.payment.country,
            street: [this.payment.streetAddress, this.payment.apartmentNumber],
            company: this.payment.company,
            telephone: this.payment.phoneNumber,
            postcode: this.payment.zipCode,
            city: this.payment.city,
            firstname: this.payment.firstName,
            lastname: this.payment.lastName,
            email: this.personalDetails.emailAddress,
            region_code: this.payment.region_code ? this.payment.region_code : '',
            vat_id: this.payment.vat_id,
            extension_attributes: this.payment.extension_attributes
          },
          shipping_method_code: this.shipping.shippingMethod,
          shipping_carrier_code: this.shipping.shippingCarrier,
          payment_method_code: this.getPaymentMethod(),
          payment_method_additional: this.payment.paymentMethodAdditional
        },
        paymentDetails: {
          base_grand_total: platformTotals.base_grand_total,
          base_tax_amount: platformTotals.base_tax_amount,
          base_shipping_amount: platformTotals.base_shipping_amount,
          base_subtotal: platformTotals.base_subtotal,
          base_discount_amount: platformTotals.base_discount_amount,
          order_currency_code: platformTotals.quote_currency_code,
          coupon_code: platformTotals.coupon_code
        },
        personalDetails: this.personalDetails
      }
      if (!this.isVirtualCart) {
        this.order.addressInformation.shippingAddress = {
          region: this.shipping.state,
          region_id: this.shipping.region_id ? this.shipping.region_id : null,
          country_id: this.shipping.country,
          street: [this.shipping.streetAddress, this.shipping.apartmentNumber],
          company: '',
          telephone: this.shipping.phoneNumber,
          postcode: this.shipping.zipCode,
          city: this.shipping.city,
          firstname: this.shipping.firstName,
          lastname: this.shipping.lastName,
          email: this.personalDetails.emailAddress,
          region_code: this.shipping.region_code ? this.shipping.region_code : '',
          vat_id: this.shipping.vat_id,
          extension_attributes: this.shipping.extension_attributes
        }
      }
      return this.order
    },
    placeOrder () {
      this.checkConnection({ online: typeof navigator !== 'undefined' ? navigator.onLine : true })
      if (this.checkStocks()) {
        const order = this.prepareOrder()
        if (order) this.$store.dispatch('checkout/placeOrder', { order })
      } else {
        this.notifyNotAvailable()
      }
    },
    async savePersonalDetails () {
      await this.$store.dispatch('checkout/savePersonalDetails', this.personalDetails);
      await this.$store.dispatch('budsies/updatePersonalDetails', this.personalDetails);
    },
    saveShippingDetails () {
      this.$store.dispatch('checkout/saveShippingDetails', this.shipping)
    },
    savePaymentDetails () {
      this.$store.dispatch('checkout/savePaymentDetails', this.payment)
    },
    focusField (fieldName) {
      if (fieldName === 'password') {
        window.scrollTo(0, 0)
        this.activateSection('personalDetails')
        this.focusedField = fieldName
      }
      if (fieldName === 'email-address') {
        window.scrollTo(0, 0)
        this.activateSection('personalDetails')
        this.focusedField = fieldName
      }
    }
  },
  metaInfo () {
    return {
      title: this.$route.meta.title || i18n.t('Checkout'),
      meta: this.$route.meta.description ? [{ vmid: 'description', name: 'description', content: this.$route.meta.description }] : []
    }
  },
  asyncData ({ store, route, context }) { // this is for SSR purposes to prefetch data
    return new Promise((resolve, reject) => {
      if (!context) {
        return resolve();
      }

      const resolvedRoute = router.resolve({ name: 'detailed-cart' });

      context.output.cacheTags.add(`checkout`)
      setServerRedirect(context, localizedRoute(resolvedRoute.href));
      resolve()
    })
  }
}
