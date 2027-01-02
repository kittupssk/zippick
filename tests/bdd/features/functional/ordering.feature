Feature: Placing an order
  A customer orders ahead with a name and mobile number, and pays at the stall.

  Background:
    Given the shop is taking orders

  @practice @live @iphone @smoke
  Scenario: An order goes from the customer to the shop and back
    When the customer orders "2 mirchi bajji and 1 egg bajji"
    Then the customer sees "Sent to the shop"
    And the staff see token 1 with "2 Mirchi Bajji", "1 Egg Bajji" and a total of ₹150
    When the staff press "Accept" on token 1
    Then the customer sees "Accepted. Collect"
    When the staff press "Ready" on token 1
    Then the customer sees "Ready now, come and collect"
    When the staff press "Collected" on token 1
    Then the customer sees "Collected. Thank you!"

  @practice
  Scenario Outline: Mobile number typed as "<typed>" is accepted
    When the customer fills in an order with the mobile number "<typed>"
    And the customer presses "Place order"
    Then the staff see "Phone: 9876543210" on token 1

    Examples:
      | typed           |
      | 9876543210      |
      | +91 98765 43210 |
      | 919876543210    |
      | 09876543210     |
      | 98765-43210     |

  @practice
  Scenario Outline: Mobile number "<typed>" is refused because <reason>
    When the customer fills in an order with the mobile number "<typed>"
    And the customer presses "Place order"
    Then the customer sees "Please enter a 10-digit mobile number."
    And the staff have 0 orders

    Examples:
      | typed         | reason                    |
      |               | it is empty               |
      | 12345         | it is too short           |
      | 98765432101   | it has 11 digits          |
      | 5876543210    | Indian mobiles start 6-9  |
      | 0000000000    | it is all zeros           |
      | abcdefghij    | it has no digits          |
      | +1 9876543210 | it is not an Indian number |

  @practice
  Scenario Outline: A name that is <problem> is refused
    When the customer fills in an order with the name "<name>"
    And the customer presses "Place order"
    Then the customer sees "Please add your name for the order."
    And the staff have 0 orders

    Examples:
      | problem     | name  |
      | empty       |       |
      | only spaces | {3 spaces} |

  @practice
  Scenario Outline: Name "<name>" reaches the shop as typed
    When the customer fills in an order with the name "<name>"
    And the customer presses "Place order"
    Then the staff see "<name>" on token 1

    Examples:
      | name          |
      | శ్రీనివాస్    |
      | O'Brien       |
      | Asha & Ravi 😀 |

  @practice
  Scenario: A very long name is cut to 40 letters
    When the customer fills in an order with a name of 60 letters
    And the customer presses "Place order"
    Then the name on token 1 has 40 letters

  @practice @live
  Scenario: Tapping Place order twice makes one order
    When the customer fills in an order
    And the customer taps "Place order" twice quickly
    Then the staff see token 1
    And the staff have 1 order

  @practice
  Scenario: The cart is still there after a refresh
    Given the customer has typed "2 mirchi bajji"
    When the customer refreshes the page
    Then the customer sees "₹100"

  @practice
  Scenario: The order is still there after a refresh
    Given the customer has ordered "1 egg bajji"
    When the customer refreshes the page
    Then the customer sees "Sent to the shop"

  @practice
  Scenario: Name and number are remembered for the next order
    Given the customer has ordered "1 egg bajji" as "Ravi" with the number "9123456780"
    When the customer chooses "1 mirchi bajji" and a time
    Then the name box holds "Ravi" and the number box holds "9123456780"

  @practice
  Scenario: A customer can have two orders at once
    When the customer orders "1 egg bajji"
    And the customer orders "1 mirchi bajji"
    Then the staff see token 1 with "1 Egg Bajji" and a total of ₹50
    And the staff see token 2 with "1 Mirchi Bajji" and a total of ₹50
    And the customer sees token 2 above token 1

  @practice
  Scenario: A returning customer can repeat the last order
    Given the customer has ordered "2 mirchi bajji"
    And the staff have finished token 1
    When the customer closes the finished order
    Then the customer sees "Welcome! Same as last time?"
    When the customer presses "Order again"
    Then the customer sees "2 Mirchi Bajji"
    And the customer sees "₹100"
