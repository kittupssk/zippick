@practice
Feature: Understanding a typed or spoken order
  Speech arrives as text, so misheard food names are tested here too.

  Background:
    Given the shop is taking orders

  Scenario Outline: "<text>" is understood
    When the customer types "<text>"
    Then the order to check is "<order>" for ₹<total>

    Examples: Plain requests
      | text                              | order                           | total |
      | 2 mirchi bajji and 1 egg bajji    | 2 Mirchi Bajji, 1 Egg Bajji     | 150   |
      | mirchi bajji                      | 1 Mirchi Bajji                  | 50    |
      | two plates of mirchi bajji        | 2 Mirchi Bajji                  | 100   |
      | MIRCHI BAJJI 1                    | 1 Mirchi Bajji                  | 50    |

    Examples: Words that phones often mishear
      | text                              | order                           | total |
      | two mirchi bujji                  | 2 Mirchi Bajji                  | 100   |
      | 2 chilli bhaji                    | 2 Mirchi Bajji                  | 100   |
      | one potato bajji                  | 1 Aloo Bajji                    | 50    |
      | 1 peanut masala                   | 1 Palli Masala                  | 60    |
      | 2 brinjal bajji                   | 2 Vankaya Bajji                 | 100   |
      | 1 corn flex masala                | 1 Corn Flakes Masala            | 45    |

    Examples: Telugu
      | text                              | order                           | total |
      | రెండు మిర్చి బజ్జి                | 2 Mirchi Bajji                  | 100   |
      | ఒక ఎగ్ బజ్జి                      | 1 Egg Bajji                     | 50    |

  Scenario: The same item twice adds up
    When the customer types "1 egg bajji"
    And the customer types "2 egg bajji"
    Then the order to check is "3 Egg Bajji" for ₹150

  Scenario: A word that fits several items asks which one
    When the customer types "2 mirchi"
    Then the customer sees "Which Mirchi item would you like?"
    When the customer presses "Mirchi Bajji, ₹50"
    Then the order to check is "2 Mirchi Bajji" for ₹100

  Scenario: Removing one item keeps the rest
    When the customer types "1 egg bajji and 1 mirchi bajji"
    And the customer types "remove egg bajji"
    Then the order to check is "1 Mirchi Bajji" for ₹50

  Scenario: Removing something unknown never clears the order
    When the customer types "1 egg bajji"
    And the customer types "remove pizza"
    Then the customer sees "I could not tell what to remove"
    And the order to check is "1 Egg Bajji" for ₹50

  Scenario: Clearing the order
    When the customer types "1 egg bajji"
    And the customer types "clear"
    Then the customer sees "Your order is cleared."

  Scenario: An item that is not on the menu
    When the customer types "one pizza"
    Then the customer sees "I did not find that on the menu."

  Scenario: More than 20 of one item is cut to 20
    When the customer types "25 mirchi bajji"
    Then the customer sees "I can only do 20 Mirchi Bajji in one order."
    And the order to check is "20 Mirchi Bajji" for ₹1,000

  Scenario: The plus button stops at 20
    When the customer types "20 mirchi bajji"
    And the customer presses "One more Mirchi Bajji"
    Then the customer sees "For more than 20, please call the shop."
    And the order to check is "20 Mirchi Bajji" for ₹1,000

  Scenario: The minus button removes the last one
    When the customer types "1 egg bajji and 1 mirchi bajji"
    And the customer presses "One less Egg Bajji"
    Then the order to check is "1 Mirchi Bajji" for ₹50

  Scenario: Asking for a sold-out item
    Given the staff have marked "Egg Bajji" as sold out
    When the customer types "1 egg bajji and 1 mirchi bajji"
    Then the customer sees "Egg Bajji is sold out today."
    And the order to check is "1 Mirchi Bajji" for ₹50

  Scenario: Asking how long it takes
    When the customer types "how long will it take"
    Then the customer sees "The earliest pickup is 6:30-6:45 PM."
