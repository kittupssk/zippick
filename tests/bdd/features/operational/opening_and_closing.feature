Feature: Opening, pausing and closing the shop
  An order must never go to a shop that nobody is watching.

  @practice @live
  Scenario: Customers cannot order until staff open the shop
    Given the staff page is open but the shop is not
    Then the customer sees "The shop is not taking orders right now."
    When the staff press "Start taking orders"
    Then the customer sees "Welcome! What would you like today?"

  @practice @live
  Scenario: Pausing and starting again
    Given the shop is taking orders
    When the staff press "Pause new orders"
    Then the customer sees "The shop is very busy and has paused new orders."
    When the staff press "Start again"
    Then the customer sees "Welcome! What would you like today?"

  @practice
  Scenario: Accepted orders stay on the staff screen while paused
    Given the shop is taking orders
    And the customer has ordered "1 egg bajji"
    And the staff press "Accept" on token 1
    When the staff press "Pause new orders"
    Then the staff see token 1
    And the customer sees "Accepted. Collect"

  @practice
  Scenario: The shop pauses while a customer is ordering
    Given the shop is taking orders
    And the customer fills in an order
    When the staff press "Pause new orders"
    And the customer presses "Place order"
    Then the customer sees "The shop has stopped taking orders."
    And the staff have 0 orders

  @practice
  Scenario: Yesterday's opening does not count today
    Given the shop is live and not a test page
    And the shop is taking orders
    When 1440 minutes pass
    Then the customer sees "The shop is not taking orders right now."
    And the staff see "Not open yet"

  @practice @live
  Scenario: The staff page is closed
    Given the shop is taking orders
    When the staff page is closed
    And 5 minutes pass
    Then the customer sees "The shop is not connected right now."

  @practice
  Scenario: A short gap does not close the shop
    Given the shop is taking orders
    When the staff page is closed
    And 2 minutes pass
    Then the customer sees "Welcome! What would you like today?"

  @practice
  Scenario: Orders start again when the staff page is back
    Given the shop is taking orders
    And the staff page is closed
    And 5 minutes pass
    When the staff open their page again
    And 1 minute passes
    Then the customer sees "Welcome! What would you like today?"

  @live
  Scenario: Signing out asks first, then stops new orders
    Given the shop is taking orders
    And the customer has ordered "1 egg bajji"
    When the staff press "Sign out"
    Then the staff see "Signing out stops new orders. 1 order is still waiting."
    When the staff press "Sign out"
    Then the staff see "Staff sign-in"
    And the customer sees "has paused new orders"

  @live
  Scenario: Coming back after signing out
    Given the shop is taking orders
    And the staff press "Sign out"
    And the staff press "Sign out"
    When the owner signs in again
    And the staff press "Start again"
    Then the customer sees "Welcome! What would you like today?"
