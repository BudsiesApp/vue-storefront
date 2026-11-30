# bulk-order-quote-confirmation Specification

## Purpose

Defines the content of the "Custom Quote Request Received" page that customers see after submitting a bulk quote request that needs a manual quote.

## Requirements

### Requirement: Quote confirmation page does not promote the blog

The "Custom Quote Request Received" page SHALL tell the customer that the quote request was received and that the quote will be emailed. The page MUST NOT show a link to the blog or the sentence "You can also check out our fun blog while you wait!".

#### Scenario: Customer lands on the page after a manual-quote request

- **WHEN** a customer submits a bulk quote request that needs a manual quote and lands on the "Custom Quote Request Received" page
- **THEN** the page MUST show the "Custom Quote Request Received" heading and the message that the quote will be emailed within 1-3 business days
- **AND** the page MUST NOT contain a link to `/blog/`
- **AND** the page MUST NOT contain the text "You can also check out", "our fun blog", or "while you wait!"
