Feature: Changing the menu during the day

  Background:
    Given the shop is taking orders

  @practice @live
  Scenario: A sold-out item cannot be ordered until it is back
    When the staff mark "Egg Bajji" as sold out
    Then the customer's menu shows "Egg Bajji" as sold out
    When the staff bring back "Egg Bajji"
    Then the customer can add "Egg Bajji"

  @practice @live
  Scenario: A new price reaches customers without a refresh
    When the staff change the price of "Egg Bajji" to "58"
    Then the customer's menu shows "Egg Bajji" at "₹58"

  @practice
  Scenario Outline: Price typed as "<typed>" becomes <shown>
    When the staff change the price of "Egg Bajji" to "<typed>"
    Then the customer's menu shows "Egg Bajji" at "<shown>"

    Examples:
      | typed  | shown   |
      | 62.5   | ₹62.5   |
      | ₹70    | ₹70     |
      | 1,200  | ₹1,200  |
      | 10000  | ₹10,000 |
      | 1      | ₹1      |

  @practice
  Scenario Outline: Price "<typed>" is refused
    When the staff change the price of "Egg Bajji" to "<typed>"
    Then the staff see "That price is not valid, so nothing changed."
    And the customer's menu shows "Egg Bajji" at "₹50"

    Examples:
      | typed |
      | -4    |
      | 0     |
      | abc   |
      | 10001 |
      |       |

  @practice
  Scenario: An order already placed keeps its price, and staff are told
    Given the customer has ordered "1 egg bajji"
    When the staff change the price of "Egg Bajji" to "58"
    Then the staff see "₹50" on token 1
    And the staff see "Your menu makes this ₹58." on token 1

  @practice
  Scenario: Prices and sold-out items go back to normal the next day
    Given the staff have marked "Egg Bajji" as sold out
    And the staff change the price of "Mirchi Bajji" to "58"
    When 1440 minutes pass
    And the staff start a new day
    Then the customer can add "Egg Bajji"
    And the customer's menu shows "Mirchi Bajji" at "₹50"
