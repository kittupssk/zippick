@rules
Feature: Database rules for orders
  These talk to the database directly, without the ZipPick pages, the way an attacker would.

  Background:
    Given the database has an open shop

  Scenario: A correct order is allowed
    When "customer A" places a correct order
    Then it is allowed

  Scenario Outline: An order with <problem> is refused
    When "customer A" places an order where "<field>" is <value>
    Then it is refused

    Examples: Pretending
      | problem                     | field | value    |
      | another person's identity   | uid   | "b"      |
      | a status already accepted   | st    | "ok"     |
      | a status already collected  | st    | "done"   |
      | a skipped token number      | no    | 7        |
      | a made-up time of order     | made  | 0        |
      | an extra field              | vip   | true     |
      | a step time already filled  | t     | {"ok":1} |

    Examples: Wrong values
      | problem                     | field | value          |
      | a short phone number        | phone | "12345"        |
      | a phone that starts with 5  | phone | "5876543210"   |
      | a phone that is a number    | phone | 9876543210     |
      | text after the phone        | phone | "9876543210x"  |
      | no name                     | name  | ""             |
      | a name of 41 letters        | name  | "aaaaaaaaaabbbbbbbbbbccccccccccddddddddddE" |
      | a zero total                | total | 0              |
      | a negative total            | total | -5             |
      | a total above ₹20,000       | total | 20001          |
      | a total that is text        | total | "50"           |
      | no items                    | l     | ""             |

    Examples: Wrong times
      | problem                     | field | value  |
      | a time before opening       | slot  | 600    |
      | a time that ends after closing | slot | 1320 |
      | a time between two slots    | slot  | 1141   |
      | a time that is text         | slot  | "1140" |
      | another day                 | day   | "2020-01-01" |

  Scenario Outline: An order without "<field>" is refused
    When "customer A" places an order without "<field>"
    Then it is refused

    Examples:
      | field |
      | name  |
      | phone |
      | total |
      | slot  |
      | day   |
      | uid   |

  Scenario: An item list larger than 3,000 letters is refused
    When "customer A" places an order with an item list of 3001 letters
    Then it is refused

  Scenario: An order without signing in is refused
    When "a visitor who is not signed in" places a correct order
    Then it is refused

  Scenario Outline: An order is refused when the shop <state>
    Given the shop <state>
    When "customer A" places a correct order
    Then it is refused

    Examples:
      | state                               |
      | is paused                           |
      | was last seen 10 minutes ago        |
      | was opened for yesterday only       |
      | has never opened                    |

  Scenario: An order for a time that has passed is refused
    Given the shop is open for yesterday
    When "customer A" places an order for yesterday
    Then it is refused

  Scenario Outline: The token counter cannot be cheated by <trick>
    When "customer A" tries to cheat the counter by <trick>
    Then it is refused

    Examples:
      | trick                                  |
      | placing an order without counting it   |
      | counting an order that does not exist  |
      | counting a different time              |
      | leaving the time uncounted             |
      | adding two at once                     |
      | setting the counter back to zero       |
      | adding an extra field to the counter   |

  Scenario: The third order for a time that holds two is refused
    Given "customer A" has placed an order
    And "customer B" has placed an order
    When "customer A" places a correct order
    Then it is refused

  Scenario: Another time is still free
    Given "customer A" has placed an order
    And "customer B" has placed an order
    When "customer A" places an order where "slot" is 1155
    Then it is allowed
