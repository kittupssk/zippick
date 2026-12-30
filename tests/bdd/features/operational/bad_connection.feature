@live
Feature: Weak or lost internet

  Background:
    Given the shop is taking orders

  Scenario: An order without internet is never shown as placed
    Given the customer fills in an order
    When the customer loses the internet
    And the customer presses "Place order"
    Then the customer sees "We could not confirm your order."

  Scenario: Trying again after a lost connection makes one order
    Given the customer fills in an order
    And the customer loses the internet
    And the customer presses "Place order"
    And the customer sees "We could not confirm your order."
    When the customer's internet is back
    And the customer presses "Place order"
    Then the customer sees "Sent to the shop"
    And the staff have 1 order

  Scenario: The shop's answer arrives after the customer reconnects
    Given the customer has ordered "1 egg bajji"
    And the customer loses the internet
    When the staff press "Accept" on token 1
    And the customer's internet is back
    Then the customer sees "Accepted. Collect"

  Scenario: Staff are told when they are offline
    When the staff lose the internet
    Then the staff see "No internet. New orders will not appear until it is back."
    When the staff's internet is back
    Then the staff do not see "No internet."
