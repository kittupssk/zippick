@live
Feature: Only the shop's staff see orders

  Scenario: Nobody is signed in
    Given a stranger opens the staff page
    Then the staff see "Staff sign-in"
    And the staff do not see "Taking orders"

  Scenario: A Google account that the shop has not added
    Given a stranger opens the staff page
    When the stranger signs in as "stranger@example.com"
    Then the staff see "This account cannot see orders"
    And the staff see "stranger@example.com is not on the staff list"

  Scenario: Staff who are removed cannot come back in
    Given the shop is taking orders
    And the owner's account is removed from the staff list
    When the staff refresh the page
    Then the staff see "This account cannot see orders"

  Scenario: Signing out hides customer details
    Given the shop is taking orders
    And the customer has ordered "1 egg bajji"
    When the staff press "Sign out"
    And the staff press "Sign out"
    Then the staff do not see "9876543210"

  Scenario: One customer cannot open another customer's order
    Given the shop is taking orders
    And the customer has ordered "1 egg bajji"
    When another customer asks for token 1 by its number
    Then nothing is returned
