Feature: Handling orders as staff

  Background:
    Given the shop is taking orders

  @practice
  Scenario: Accepted orders are grouped by pickup time, earliest first
    Given the customer has ordered "1 egg bajji" for "7:30-7:45 PM"
    And the customer has ordered "2 mirchi bajji" for "6:30-6:45 PM"
    When the staff press "Accept" on token 1
    And the staff press "Accept" on token 2
    Then the staff see the tokens in the order "2, 1"

  @practice
  Scenario: The cooking list adds up orders for the same time
    Given the customer has ordered "1 egg bajji" for "6:30-6:45 PM"
    And the customer has ordered "2 egg bajji" for "6:30-6:45 PM"
    When the staff press "Accept" on token 1
    And the staff press "Accept" on token 2
    Then the cooking list shows "3 Egg Bajji"

  @practice @live
  Scenario: Undoing a wrong tap on Collected
    Given the customer has ordered "1 egg bajji"
    And the staff press "Accept" on token 1
    When the staff press "Collected" on token 1
    And the staff press "Undo"
    Then the customer sees "Accepted. Collect"
    And the staff see token 1

  @practice
  Scenario: Undoing a wrong tap on Can't make it
    Given the customer has ordered "1 egg bajji"
    When the staff press "Can't make it" on token 1
    And the staff press "Undo"
    Then the customer sees "Sent to the shop"

  @practice
  Scenario: Not collected appears only after the pickup time starts
    Given the customer has ordered "1 egg bajji" for "6:30-6:45 PM"
    When the staff press "Accept" on token 1
    Then token 1 has no "Not collected" button
    When 31 minutes pass
    Then token 1 has a "Not collected" button

  @practice
  Scenario: An order nobody collected is marked late
    Given the customer has ordered "1 egg bajji" for "6:30-6:45 PM"
    And the staff press "Accept" on token 1
    When 46 minutes pass
    Then the staff see "(late)" on token 1

  @practice
  Scenario Outline: Staff see that a customer <history>
    Given the customer has ordered "1 egg bajji" for "6:30-6:45 PM"
    And the staff press "Accept" on token 1
    And 31 minutes pass
    And the staff press "<action>" on token 1
    When the customer orders "1 mirchi bajji"
    Then the staff see "<badge>" on token 2

    Examples:
      | history                  | action        | badge                  |
      | collected before         | Collected     | 1 collected before     |
      | missed a pickup before   | Not collected | 1 not collected before |

  @practice @live
  Scenario: A first-time customer is marked as new
    When the customer orders "1 egg bajji"
    Then the staff see "New customer" on token 1

  @practice
  Scenario: The phone number is plain text with no call button
    When the customer orders "1 egg bajji"
    Then the staff see "Phone: 9876543210" on token 1
    And token 1 has no links
