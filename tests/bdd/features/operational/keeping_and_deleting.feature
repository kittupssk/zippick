Feature: Keeping orders for 30 days

  Background:
    Given the shop is taking orders

  @practice @live
  Scenario: Old orders are summed up first and then deleted
    Given there is a finished order from 31 days ago
    And there is a finished order from 29 days ago
    When the staff refresh the page
    Then the order from 31 days ago is deleted but its day is still in the summary
    And the order from 29 days ago is kept
