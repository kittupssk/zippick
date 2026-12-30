@practice
Feature: Ringing for new orders
  The page plays a sound too quiet to hear so that a locked phone keeps it running.
  A real locked phone still has to be tested by hand.

  Scenario: The page keeps itself awake while the shop is open
    Given the shop is taking orders
    Then the quiet sound is playing
    And the phone is not ringing

  Scenario Outline: The phone rings until the staff press "<answer>"
    Given the shop is taking orders
    When the customer orders "1 egg bajji"
    Then the phone is ringing
    When the staff press "<answer>" on token 1
    Then the phone is not ringing
    And the quiet sound is playing

    Examples:
      | answer        |
      | Accept        |
      | Can't make it |

  Scenario: It keeps ringing while another order is unanswered
    Given the shop is taking orders
    And the customer has ordered "1 egg bajji"
    And the customer has ordered "1 mirchi bajji"
    When the staff press "Accept" on token 1
    Then the phone is ringing

  Scenario: It stops when the customer cancels
    Given the shop is taking orders
    And the customer has ordered "1 egg bajji"
    When the customer cancels the order
    Then the phone is not ringing

  Scenario: A refresh turns the sound off, so staff are warned
    Given the shop is taking orders
    When the staff refresh the page
    Then the staff see "Sound is off. You will not hear new orders."
    When the staff press "Turn on the sound"
    Then the quiet sound is playing

  Scenario: The quiet sound stops after closing time
    Given the time in India is "9:50 PM"
    And the shop is live and not a test page
    And the shop is taking orders
    When 15 minutes pass
    Then the quiet sound is not playing

  Scenario: The number of new orders is in the page title
    Given the shop is taking orders
    When the customer orders "1 egg bajji"
    Then the staff page title starts with "(1 new)"
