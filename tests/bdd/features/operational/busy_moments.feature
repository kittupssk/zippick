@live
Feature: Many customers at the same moment

  Scenario: Orders at the same moment get different tokens
    Given the shop is taking orders
    When 5 customers place an order at the same moment
    Then the staff have 5 orders
    And every token is different

  Scenario: Only one customer gets the last place
    Given each time holds 1 order
    And the shop is taking orders
    When 2 customers place an order for the same time at the same moment
    Then the staff have 1 order
    And one customer is told "That time just filled up. Please choose another."

  Scenario: Two staff phones stay in step
    Given the shop is taking orders
    And a second staff phone is signed in
    And the customer has ordered "1 egg bajji"
    When the staff press "Accept" on token 1
    Then the second staff phone shows token 1 as accepted
