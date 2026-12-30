@practice
Feature: Harmful text is shown as text and never runs

  Background:
    Given the shop is taking orders

  Scenario Outline: Name: <text>
    When the customer fills in an order with the name "<text>"
    And the customer presses "Place order"
    Then the staff see "<text>" on token 1
    And no harmful code ran on any page

    Examples:
      | text                                   |
      | <script>hacked=1</script>              |
      | <img src=x onerror=hacked=1>           |
      | \"><svg onload=hacked=1>               |
      | ' onmouseover='hacked=1                |

  Scenario Outline: Typed order: <text>
    When the customer types "<text>"
    Then the customer sees "<text>"
    And no harmful code ran on any page

    Examples:
      | text                                   |
      | <img src=x onerror=hacked=1>           |
      | <script>hacked=1</script>              |

  Scenario: Harmful item names sent straight to the database
    When an attacker sends an order with the item "<img src=x onerror=hacked=1>"
    Then the staff see "<img src=x onerror=hacked=1>" on token 1
    And the staff see "Some items are not on your menu." on token 1
    And no harmful code ran on any page

  Scenario: An order with a false low price
    When an attacker sends an order for 5 "Egg Bajji" with a total of ₹1
    Then the staff see "Your menu makes this ₹250. Please check before accepting." on token 1

  Scenario Outline: A broken order does not break the staff screen (<items>)
    When an attacker sends an order whose item list is "<items>"
    And the customer orders "1 egg bajji"
    Then the staff see token 1
    And the staff see token 2 with "1 Egg Bajji" and a total of ₹50

    Examples:
      | items    |
      | not json |
      | {}       |
      | null     |
      | [null]   |
      | [{}]     |

  Scenario: Broken saved data on the phone does not lock the customer out
    Given the customer's saved data is damaged
    When the customer refreshes the page
    Then the customer sees "Welcome! What would you like today?"
