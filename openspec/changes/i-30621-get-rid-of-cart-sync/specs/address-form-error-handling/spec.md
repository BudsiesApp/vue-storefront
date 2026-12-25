# Spec Delta

## MODIFIED Requirements

### Requirement: TaskQueue response errors keep existing customer messages

The storefront SHALL hide technical details of unprocessable HTTP responses. Cart option changes SHALL use the translated cart connection message for unreadable responses and transport failures, and preserve the API message for ordinary rejections. The Tax ID request page SHALL retain its existing fallback for `TaskResponseError` and its existing behavior for other failures. The legacy password reset page remains excluded.

#### Scenario: Cart item option update receives a gateway error page
- **WHEN** removing or restoring a cart item option fails because the cart API returns an HTML 502 response
- **THEN** the notification shows “Something went wrong. Please try again.”
- **AND** it does not show the request URL, token or cart ID

#### Scenario: Cart item option update fails with a server message
- **WHEN** removing or restoring a cart item option is rejected with a usable API message for an existing cart
- **THEN** the notification shows that message unchanged

#### Scenario: Cart item option update loses the connection
- **WHEN** the option request fails without a response
- **THEN** the notification shows “Something went wrong. Please try again.” once

#### Scenario: Tax ID request receives a gateway error page
- **WHEN** submitting a Tax ID fails because the API returns an HTML 503 response
- **THEN** the page shows the translated "Failed to submit Tax ID" fallback and not the technical response error

#### Scenario: Tax ID request fails without an HTTP response
- **WHEN** submitting a Tax ID fails because of a network failure
- **THEN** the page shows the same message as before this change
