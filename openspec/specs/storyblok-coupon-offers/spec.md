# storyblok-coupon-offers Specification

## Purpose

Defines Storyblok coupon offers and their integration with the storefront cart coupon workflow.

## Requirements

### Requirement: Storyblok landing-page coupon offers are actionable
The system SHALL provide a dedicated Storyblok landing-page coupon-offer component that renders a configured coupon code as a coupon action. The component SHALL use the same reusable coupon-item presentation as the detailed cart coupon offer.

#### Scenario: Customer applies an eligible coupon from a landing page
- **WHEN** a customer activates a Storyblok coupon offer, no different coupon is active, and the cart accepts the configured code
- **THEN** the system MUST dispatch the existing cart coupon application flow for that code
- **THEN** the system MUST show that the coupon was applied

#### Scenario: Existing Storyblok link button is rendered
- **WHEN** a Storyblok `button_item` is rendered on a landing page
- **THEN** the system MUST retain its existing link behavior independently of coupon-offer configuration

#### Scenario: Coupon offer is rendered in the detailed cart
- **WHEN** the detailed cart renders an eligible existing cart-line coupon offer
- **THEN** the system MUST render that offer through the shared coupon-item presentation
- **THEN** the offer MUST retain its existing coupon code, configured promotion text, and cart coupon state behavior

#### Scenario: Coupon offer is rendered in Storyblok editor preview
- **WHEN** a Storyblok coupon offer is rendered in editor preview mode
- **THEN** the coupon action MUST be disabled

### Requirement: Landing-page coupon offers without a server cart are saved in the cart
The existing cart module SHALL persist one pending coupon code when a customer selects a merchant-configured Storyblok coupon offer before a server cart exists. The customer-facing confirmation MUST state that the coupon was saved and will be applied automatically after a cart is created, not that it was applied.

#### Scenario: Customer selects a coupon before a server cart exists
- **WHEN** a customer activates an actionable Storyblok coupon offer while the cart has no server token
- **THEN** the system MUST save that code as the pending coupon intent
- **THEN** the system MUST notify the customer that the coupon was saved and will be applied automatically after a cart is created rather than applied immediately

#### Scenario: Pending intent survives a client refresh
- **WHEN** a pending coupon intent has been saved and the customer reloads the storefront in the same browser
- **THEN** the system MUST restore the pending coupon intent on the client

#### Scenario: Customer selects a coupon with a server cart
- **WHEN** a customer activates a Storyblok coupon offer while the cart has a server token
- **THEN** the system MUST follow the existing cart-line coupon offer application and interaction-state behavior
- **THEN** the system MUST NOT save a pending coupon merely because direct application does not succeed

#### Scenario: Cart is cleared
- **WHEN** the cart is cleared while a pending coupon intent is stored
- **THEN** the system MUST clear the pending coupon intent from state and browser storage

### Requirement: Pending coupon is applied from the existing cart connection flow
After a change or pull successfully refreshes a nonempty cart, the storefront SHALL try the saved code through the existing coupon flow if no coupon is active or being processed. It SHALL clear the saved code on success and preserve the existing interaction safeguards.

#### Scenario: Product addition creates a server cart after the coupon was saved
- **WHEN** the first add creates a cart and fresh totals show no coupon
- **THEN** the storefront tries the saved code once and refreshes totals on successful application

#### Scenario: Customer login creates or connects a server cart
- **WHEN** login loads a nonempty cart and fresh totals show no coupon
- **THEN** the storefront tries the saved code once and clears it on success

#### Scenario: Server cart is not created or connected
- **WHEN** no usable server cart exists
- **THEN** the code remains pending without a coupon request

#### Scenario: Pending coupon does not apply after cart connection
- **WHEN** Magento rejects the saved code
- **THEN** the code remains pending without a separate retry schedule

#### Scenario: A different coupon is active when the cart is connected
- **WHEN** refreshed totals already show a different code
- **THEN** the active coupon stays in place
