Feature: Daily summary for the shop

  Background:
    Given the shop is taking orders

  @practice
  Scenario: A day with no orders
    When the staff open "Summary"
    Then the staff see "No orders yet today."

  @practice
  Scenario: Only collected orders count as sales
    Given the customer has ordered "1 egg bajji"
    And the customer has ordered "2 mirchi bajji"
    And the customer has ordered "1 aloo bajji"
    And the staff have finished token 1
    And the staff press "Can't make it" on token 2
    When the staff open "Summary"
    Then the summary shows ₹50 sales, 1 collected, 0 not collected and 3 orders
    And the staff see "Also 1 still open, 1 declined by you."

  @practice @live
  Scenario: Yesterday is summed up when staff open their page
    Given yesterday had these orders:
      | no | status | total | accepted after |
      | 1  | done   | 100   | 2              |
      | 2  | done   | 200   | 4              |
      | 3  | missed | 100   | 9              |
    When the staff refresh the page
    And the staff open "Summary"
    And the staff press "Yesterday"
    Then the summary shows ₹300 sales, 2 collected, 1 not collected and 3 orders
    And the summary shows "4 minutes" to accept
    And the most ordered item is "Egg Bajji" with 6

  @practice
  Scenario: A cancelled order is not in Most ordered
    Given the customer has ordered "5 egg bajji"
    And the customer cancels the order
    And the customer has ordered "1 mirchi bajji"
    When the staff open "Summary"
    Then the most ordered item is "Mirchi Bajji" with 1
