@deployed
Feature: The published site
  Runs after each deployment. It only looks at the real site and never places an order.

  Scenario: The customer page reaches the real database
    When a visitor opens "bcd/" on the published site
    Then the page connects to the shop
    And the page is the version that was just built

  Scenario: The staff page asks for a sign-in
    When a visitor opens "bcd/staff/" on the published site
    Then the visitor sees "Staff sign-in"

  Scenario: Source files are not published
    Then the published site does not serve "shops/bcd.xlsx"
    And the published site does not serve "firestore.rules"
    And the published site does not serve "src/live.js"
