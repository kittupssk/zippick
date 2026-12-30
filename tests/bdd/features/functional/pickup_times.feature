Feature: Choosing a pickup time
  Times are 15 minutes long, need 20 minutes' notice, and hold a fixed number of orders.

  @practice
  Scenario Outline: At <now> the first time offered is <first>
    Given the time in India is "<now>"
    And the shop is taking orders
    When the customer chooses "1 egg bajji"
    Then the first time offered is "<first>"

    Examples:
      | now      | first         |
      | 10:00 AM | 5:00-5:15 PM  |
      | 4:39 PM  | 5:00-5:15 PM  |
      | 4:41 PM  | 5:15-5:30 PM  |
      | 6:00 PM  | 6:30-6:45 PM  |
      | 9:24 PM  | 9:45-10:00 PM |

  @practice
  Scenario: The last time ends when the shop closes
    Given the shop is taking orders
    When the customer chooses "1 egg bajji"
    Then the last time offered is "9:45-10:00 PM"

  @practice
  Scenario: A live shop takes no orders when it is too late
    Given the shop is live and not a test page
    And the time in India is "9:20 PM"
    And the shop is taking orders
    When 10 minutes pass
    Then the customer sees "The shop is not taking orders right now."

  @practice
  Scenario Outline: A phone set to <zone> time still shows India's times
    Given the customer's phone is set to "<zone>"
    And the shop is taking orders
    When the customer chooses "1 egg bajji"
    Then the first time offered is "6:30-6:45 PM"

    Examples:
      | zone             |
      | America/New_York |
      | Australia/Sydney |
      | UTC              |

  @practice @live
  Scenario: A full time cannot be chosen
    Given each time holds 1 order
    And the shop is taking orders
    And the customer has ordered "1 egg bajji" for the first time
    When the customer chooses "1 mirchi bajji"
    Then the first time is marked "Full"

  @practice @live
  Scenario: Cancelling frees the place
    Given each time holds 1 order
    And the shop is taking orders
    And the customer has ordered "1 egg bajji" for the first time
    When the customer cancels the order
    And the customer chooses "1 mirchi bajji"
    Then no time is marked "Full"

  @practice
  Scenario: Every time is full
    Given each time holds 1 order
    And the shop is open from "5:00 PM" to "7:00 PM"
    And the shop is taking orders
    When the customer orders "1 egg bajji"
    And the customer orders "1 egg bajji"
    Then the customer sees "Every pickup time is full. Please check again soon."

  @practice
  Scenario: The chosen time passes while the customer is still typing
    Given the shop is taking orders
    And the customer fills in an order
    When 40 minutes pass
    And the customer presses "Place order"
    Then the customer sees "That time is no longer free. Please choose another."
    And the staff have 0 orders
