# Spec Delta

## Purpose

Keep open storefront tabs consistent with confirmed cart changes without overwriting checkout details from a passive tab.

## ADDED Requirements

### Requirement: Share the current cart without echoing it

Tabs SHALL immediately consume shared cart ID, items, matching cart totals and pending coupon changes without writing received values back or sending shopper analytics. Busy state and waiting quantities SHALL stay local.

#### Scenario: Another tab saves a quantity
- **WHEN** the writing tab stores the confirmed lines and later its refreshed totals
- **THEN** the receiving tab displays both updates as they arrive, without requiring navigation
- **AND** totals for a different cart are ignored

#### Scenario: Checkout is already open
- **WHEN** a tab that refreshed this cart successfully has checkout open at 150 and another tab removes a line and publishes matching refreshed totals of 100
- **THEN** the receiving tab uses 100 for display, payment including final submission, and subsequent eligible analytics events
- **AND** matching live totals can restore express availability once other guards pass, without an event for receipt

#### Scenario: No successful local refresh
- **WHEN** matching live totals arrive before this tab has successfully refreshed the current cart
- **THEN** the tab can display them but they cannot enable payment or supply analytics totals
- **AND** receipt neither completes a required local refresh nor clears a local failure

#### Scenario: Logout or order placement
- **WHEN** another tab removes the cart ID
- **THEN** the receiving tab clears the previous cart and cancelled work cannot restore it or trigger a pull

### Requirement: Confirm changed lines when visible

A visible tab SHALL confirm changed line IDs, quantities or options once, one second after the last change. A cart ID, price or catalog change alone SHALL NOT schedule confirmation. Hidden tabs SHALL defer confirmation and reconnect reads until visible, then reread browser storage, adopt missed changes and check changed lines or deferred work once.

#### Scenario: Confirmation agrees
- **WHEN** a burst of remote changes ends and the server returns the same line IDs, quantities and options
- **THEN** the receiving tab keeps the originating tab's totals without sending a refresh, address or shipping method unless its own refresh is due

#### Scenario: Hidden or suspended tab
- **WHEN** line changes arrive while hidden or browser suspension prevents delivery
- **THEN** no confirmation runs while hidden and opening the tab adopts the current data and triggers one check
- **AND** returning with no change or deferred work sends no request

#### Scenario: Network returns
- **WHEN** connectivity returns after a different tab changed the cart
- **THEN** the tab reads the current server cart when visible without writing its older memory copy back

#### Scenario: Concurrent edits
- **WHEN** two tabs change different items and each initially stores a partial result
- **THEN** Magento retains both changes and the tabs converge on both
- **AND** a differing confirmation replaces local and stored items and starts the ordinary refresh for a nonempty cart

### Requirement: Supersede stale tab reads

When newer shared lines or totals arrive during active cart work, the tab SHALL invalidate stale results and queue a cart read. Late responses SHALL never restore a replaced cart.

#### Scenario: A slow read or refresh finishes last
- **WHEN** another tab's changes arrive before a pull or methods and totals request completes
- **THEN** the older lines or amounts cannot overwrite the newer data
- **AND** the queued read reconciles the current cart without replaying a write
