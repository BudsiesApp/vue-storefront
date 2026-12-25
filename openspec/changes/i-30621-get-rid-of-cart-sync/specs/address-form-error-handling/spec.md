# Spec Delta

## MODIFIED Requirements

### Requirement: TaskQueue response errors keep existing customer messages

The storefront SHALL hide technical response details. Cart option changes SHALL use the translated cart connection error for lost or unreadable responses and preserve Magento's rejection text. The Tax ID page SHALL retain its fallback for `TaskResponseError` and its handling of other failures. The legacy password reset page remains excluded.

#### Scenario: Cart item option update receives a gateway error page
- **WHEN** removing or restoring an option receives an HTML 502 page or loses the connection
- **THEN** the notification shows “Something went wrong. Please try again.” once
- **AND** it does not show the request URL, token or cart ID

#### Scenario: Cart item option update fails with a server message
- **WHEN** removing or restoring a cart item option is rejected with a usable API message for an existing cart
- **THEN** the notification shows that message unchanged

#### Scenario: Tax ID request receives a gateway error page
- **WHEN** submitting a Tax ID fails because the API returns an HTML 503 response
- **THEN** the page shows the translated "Failed to submit Tax ID" fallback and not the technical response error

#### Scenario: Tax ID request fails without an HTTP response
- **WHEN** submitting a Tax ID fails because of a network failure
- **THEN** the page shows the same message as before this change
