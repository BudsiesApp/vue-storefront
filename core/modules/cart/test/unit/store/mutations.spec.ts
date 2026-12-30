import * as types from '../../../store/mutation-types'
import cartMutations from '../../../store/mutations'
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus'
jest.mock('@vue-storefront/core/helpers', () => ({
  once: (str) => jest.fn()
}))

jest.mock('src/modules/customization-system', () => ({
  isEmailCustomization: () => false,
  isFileUploadValue: () => false
}))

EventBus.$emit = jest.fn()

jest.mock('@vue-storefront/core/store', () => ({
  state: {
    config: {}
  }
}))

describe('Cart mutations', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('CART_SAVE_ITEM', () => {
    const save = (cartItems: any[], product: any, sentItemId?: number) => {
      const stateMock = { cartItems }
      ;(cartMutations as any)[types.CART_SAVE_ITEM](stateMock, { product, sentItemId })

      return stateMock.cartItems
    }

    it('appends a new line', () => {
      expect(save([{ server_item_id: 1 }], { server_item_id: 2 })).toEqual([{ server_item_id: 1 }, { server_item_id: 2 }])
    })

    it('replaces the sent line, also when the item got a new ID', () => {
      expect(save([{ server_item_id: 1 }, { server_item_id: 2 }], { server_item_id: 3 }, 1))
        .toEqual([{ server_item_id: 3 }, { server_item_id: 2 }])
    })

    it('replaces the line with the returned ID when the server joined the items', () => {
      expect(save([{ server_item_id: 1, qty: 1 }], { server_item_id: 1, qty: 2 }))
        .toEqual([{ server_item_id: 1, qty: 2 }])
    })
  })

  describe('CART_DEL_ITEM', () => {
    it('removes only the line with the item ID', () => {
      const stateMock = { cartItems: [{ sku: 'foo', server_item_id: 1 }, { sku: 'foo', server_item_id: 2 }] }

      ;(cartMutations as any)[types.CART_DEL_ITEM](stateMock, { product: { sku: 'foo', server_item_id: 1 } })

      expect(stateMock.cartItems).toEqual([{ sku: 'foo', server_item_id: 2 }])
    })
  })

  describe('CART_UPD_ITEM_PROPS', () => {
    it('updates product properties by sku', () => {
      const stateMock = {
        cartItems: [
          {
            sku: 'foo',
            someProp: 'bar',
            qty: 10
          }
        ]
      }
      const expectedState = {
        cartItems: [
          {
            qty: 20,
            sku: 'foo',
            someProp: 'baz'
          }
        ]
      }
      const wrapper = (mutations: any) => mutations[types.CART_UPD_ITEM_PROPS](
        stateMock,
        {
          product: { sku: 'foo', someProp: 'baz', qty: 20 }
        }
      )
      let firstEmitCall = []

      EventBus.$emit.mockImplementationOnce((eventName, args) => {
        firstEmitCall.push(eventName)
        firstEmitCall.push(args)
      })
      wrapper(cartMutations)

      expect(firstEmitCall).toEqual(['cart-before-itemchanged', { item: expectedState.cartItems[0] }])
      expect(EventBus.$emit).toBeCalledWith('cart-after-itemchanged', { item: expectedState.cartItems[0] })
      expect(stateMock).toEqual(expectedState)
    })

    it('updates product properties by server_item_id', () => {
      const stateMock = {
        cartItems: [
          {
            sku: 'foo',
            server_item_id: 123,
            someProp: 'bar',
            qty: 10
          }
        ]
      }
      const expectedState = {
        cartItems: [
          {
            server_item_id: 123,
            qty: 20,
            sku: 'bar',
            someProp: 'baz'
          }
        ]
      }
      const wrapper = (mutations: any) => mutations[types.CART_UPD_ITEM_PROPS](
        stateMock,
        {
          product: { server_item_id: 123, sku: 'bar', someProp: 'baz', qty: 20 }
        }
      )
      let firstEmitCall = []

      EventBus.$emit.mockImplementationOnce((eventName, args) => {
        firstEmitCall.push(eventName)
        firstEmitCall.push(args)
      })
      wrapper(cartMutations)

      expect(firstEmitCall).toEqual(['cart-before-itemchanged', { item: expectedState.cartItems[0] }])
      expect(EventBus.$emit).toBeCalledWith('cart-after-itemchanged', { item: expectedState.cartItems[0] })
      expect(stateMock).toEqual(expectedState)
    })

    it('doesn\'t update anything if product is not found in cart', () => {
      const stateMock = {
        cartItems: [
          {
            sku: 'foo',
            someProp: 'bar',
            qty: 10
          }
        ]
      }
      const expectedState = { ...stateMock }
      const wrapper = (mutations: any) => mutations[types.CART_UPD_ITEM_PROPS](
        stateMock,
        {
          product: { sku: 'qux', someProp: 'baz', qty: 20 }
        }
      )

      wrapper(cartMutations)

      expect(EventBus.$emit).not.toBeCalled()
      expect(stateMock).toEqual(expectedState)
    })
  })

  it('CART_UPD_SHIPPING sets given shipping method', () => {
    const stateMock = {
      shipping: 'foo'
    }
    const expectedState = {
      shipping: 'bar'
    }
    const wrapper = (mutations: any) => mutations[types.CART_UPD_SHIPPING](
      stateMock,
      expectedState.shipping
    )

    wrapper(cartMutations)

    expect(stateMock).toEqual(expectedState)
  })

  it('CART_LOAD_CART initializes cart with given products', () => {
    const stateMock = {}
    const expectedState = {
      cartItems: [
        {
          sku: 'foo',
          qty: 10
        }
      ],
      cartIsLoaded: true
    }
    const wrapper = (mutations: any) => mutations[types.CART_LOAD_CART](
      stateMock,
      expectedState.cartItems
    )
    wrapper(cartMutations)

    expect(EventBus.$emit).toBeCalledWith('sync/PROCESS_QUEUE', expect.anything())
    expect(EventBus.$emit).toBeCalledWith('application-after-loaded')
    expect(EventBus.$emit).toBeCalledWith('cart-after-loaded')
    expect(stateMock).toEqual(expectedState)
  })

  it('CART_LOAD_CART initializes an empty cart when no products are given', () => {
    const stateMock = {}
    const expectedState = {
      cartItems: [],
      cartIsLoaded: true
    }
    const wrapper = (mutations: any) => mutations[types.CART_LOAD_CART](
      stateMock
    )

    wrapper(cartMutations)

    expect(EventBus.$emit).toBeCalledWith('sync/PROCESS_QUEUE', expect.anything())
    expect(EventBus.$emit).toBeCalledWith('application-after-loaded')
    expect(EventBus.$emit).toBeCalledWith('cart-after-loaded')
    expect(stateMock).toEqual(expectedState)
  })

  it('CART_LOAD_CART_SERVER_TOKEN saves the token and drops the totals of the earlier cart', () => {
    const stateMock = { platformTotals: {}, storedTotals: {} }
    const expectedState = {
      cartServerLastTotalsSyncDate: 0,
      cartServerToken: 'foo',
      hasTotalsRefreshFailed: false,
      itemsAfterPlatformTotals: {},
      platformTotalSegments: null,
      platformTotals: null,
      storedTotals: null
    }
    const wrapper = (mutations: any) => mutations[types.CART_LOAD_CART_SERVER_TOKEN](
      stateMock,
      expectedState.cartServerToken
    )

    wrapper(cartMutations)

    expect(stateMock).toEqual(expectedState)
  })

  it('CART_UPD_TOTALS updates totals related data', () => {
    const stateMock = {}
    const expectedState = {
      itemsAfterPlatformTotals: ['foo'],
      platformTotals: {
        bar: 1 /** @todo replace with real alike data to show what it can be filled with */
      },
      platformTotalSegments: [
        { 'code': 'subtotal', 'title': 'Subtotal', 'value': 39.36 },
        { 'code': 'grand_total', 'title': 'Grand Total', 'value': 39.36, 'area': 'footer' }
      ]
    }
    const wrapper = (mutations: any) => mutations[types.CART_UPD_TOTALS](
      stateMock,
      {
        itemsAfterPlatformTotals: expectedState.itemsAfterPlatformTotals,
        platformTotals: expectedState.platformTotals,
        platformTotalSegments: expectedState.platformTotalSegments
      }
    )

    wrapper(cartMutations)

    expect(EventBus.$emit).toBeCalledWith('cart-after-updatetotals', {
      platformTotals: expectedState.platformTotals,
      platformTotalSegments: expectedState.platformTotalSegments
    })
    expect(stateMock).toEqual(expectedState)
  })

  it('CART_UPD_PAYMENT sets given payment method', () => {
    const stateMock = {
      payment: 'foo'
    }
    const expectedState = {
      payment: 'bar'
    }
    const wrapper = (mutations: any) => mutations[types.CART_UPD_PAYMENT](
      stateMock,
      expectedState.payment
    )

    wrapper(cartMutations)

    expect(stateMock).toEqual(expectedState)
  })

  it('CART_TOGGLE_MICROCART changes microcart open status to the opposite one', () => {
    const stateMock = {
      isMicrocartOpen: true
    }
    const expectedState = {
      isMicrocartOpen: false
    }
    const wrapper = (mutations: any) => mutations[types.CART_TOGGLE_MICROCART](
      stateMock
    )

    wrapper(cartMutations)

    expect(stateMock).toEqual(expectedState)
  })
})
