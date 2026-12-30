Feature: Following and cancelling an order

  Background:
    Given the shop is taking orders
    And the customer has ordered "1 egg bajji"

  @practice @live
  Scenario: The shop cannot make it
    When the staff press "Can't make it" on token 1
    Then the customer sees "Sorry, the shop cannot make this order"
    And the customer sees "Nothing to pay."

  @practice @live
  Scenario: The customer cancels before the shop accepts
    When the customer cancels the order
    Then the customer sees "Cancelled"
    And the staff see "No orders waiting."

  @practice
  Scenario: The customer cancels after the shop accepts
    Given the staff press "Accept" on token 1
    When the customer cancels the order
    Then the staff see "No orders waiting."

  @practice
  Scenario: One tap on Cancel is not enough
    When the customer presses "Cancel order"
    Then the customer sees "Press Cancel order again to confirm."
    And the staff see token 1

  @practice
  Scenario: A forgotten first tap on Cancel does not count later
    When the customer presses "Cancel order"
    And 1 minute passes
    And the customer presses "Cancel order"
    Then the customer sees "Press Cancel order again to confirm."
    And the staff see token 1

  @practice
  Scenario: An order that is ready cannot be cancelled
    When the staff press "Accept" on token 1
    And the staff press "Ready" on token 1
    Then the customer sees "Ready now, come and collect"
    And the customer has no "Cancel order" button

  @live
  Scenario: Cancel pressed at the moment the order becomes ready
    When the staff press "Accept" on token 1
    And the staff press "Ready" on token 1
    Then a late cancel by the customer is refused

  @practice
  Scenario: The shop has not answered for five minutes
    When 6 minutes pass
    Then the customer sees "The shop has not answered yet"
    And the customer sees "Please wait for the shop to accept before you go."

  @practice
  Scenario: A finished order can be put away
    Given the staff have finished token 1
    When the customer closes the finished order
    Then the customer does not see "Collected. Thank you!"

  @practice
  Scenario: There is no arrived button
    Given the staff press "Accept" on token 1
    Then the customer has no "I have arrived" button
