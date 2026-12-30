@rules
Feature: Database rules for who can see and change what

  Background:
    Given the database has an open shop
    And "customer A" has placed an order

  Scenario Outline: <who> reading customer A's order: <result>
    When "<who>" reads order 1
    Then it is <result>

    Examples:
      | who                              | result  |
      | customer A                       | allowed |
      | the owner                        | allowed |
      | customer B                       | refused |
      | a visitor who is not signed in   | refused |
      | staff of another shop            | refused |
      | someone with an unverified email | refused |

  Scenario Outline: <who> listing every order: <result>
    When "<who>" lists all orders
    Then it is <result>

    Examples:
      | who                              | result  |
      | the owner                        | allowed |
      | customer A                       | refused |
      | a visitor who is not signed in   | refused |
      | staff of another shop            | refused |
      | someone with an unverified email | refused |

  Scenario: A customer can list their own orders
    When "customer A" lists their own orders
    Then it is allowed

  Scenario: A customer cannot search orders by phone number
    When "customer B" searches for the phone number "9876543210"
    Then it is refused

  Scenario Outline: <who> changing "<field>" of order 1 to <value>: <result>
    When "<who>" changes "<field>" of order 1 to <value>
    Then it is <result>

    Examples:
      | who                   | field | value        | result  |
      | the owner             | st    | "ok"         | allowed |
      | the owner             | st    | "declined"   | allowed |
      | the owner             | st    | "free"       | refused |
      | the owner             | phone | "9999999999" | refused |
      | the owner             | total | 1            | refused |
      | the owner             | name  | "Someone"    | refused |
      | customer A            | st    | "ok"         | refused |
      | customer A            | st    | "done"       | refused |
      | customer A            | total | 1            | refused |
      | customer A            | l     | "[]"         | refused |
      | customer B            | st    | "cancelled"  | refused |
      | staff of another shop | st    | "ok"         | refused |

  Scenario Outline: Step times: <who> <action>: <result>
    When "<who>" <action> on order 1
    Then it is <result>

    Examples:
      | who        | action                                 | result  |
      | the owner  | accepts with the real time             | allowed |
      | the owner  | accepts with a made-up time            | refused |
      | the owner  | accepts and fills in the collected time | refused |
      | customer A | fills in the accepted time             | refused |

  Scenario: Cancelling an order and freeing its time
    When "customer A" cancels order 1
    Then it is allowed

  Scenario: Cancelling without freeing the time
    When "customer A" cancels order 1 without freeing the time
    Then it is refused

  Scenario: Cancelling someone else's order
    When "customer B" cancels order 1
    Then it is refused

  Scenario: Cancelling twice to make extra room
    Given "customer A" has cancelled order 1
    When "customer A" cancels order 1
    Then it is refused

  Scenario: Cancelling after it is ready
    Given the owner has marked order 1 as ready
    When "customer A" cancels order 1
    Then it is refused

  Scenario Outline: <who> deleting order 1: <result>
    When "<who>" deletes order 1
    Then it is <result>

    Examples:
      | who                   | result  |
      | the owner             | allowed |
      | customer A            | refused |
      | staff of another shop | refused |

  Scenario Outline: <who> pausing the shop: <result>
    When "<who>" pauses the shop
    Then it is <result>

    Examples:
      | who                              | result  |
      | the owner                        | allowed |
      | customer A                       | refused |
      | a visitor who is not signed in   | refused |
      | staff of another shop            | refused |
      | someone with an unverified email | refused |

  Scenario Outline: <who> adding themselves as staff
    When "<who>" adds a staff member
    Then it is refused

    Examples:
      | who                            |
      | customer A                     |
      | the owner                      |
      | staff of another shop          |
      | a visitor who is not signed in |

  Scenario Outline: <who> reading the staff list
    When "<who>" lists the staff
    Then it is refused

    Examples:
      | who                   |
      | customer A            |
      | staff of another shop |

  Scenario Outline: <who> <action> a daily summary: <result>
    When "<who>" <action> a daily summary
    Then it is <result>

    Examples:
      | who                   | action                    | result  |
      | the owner             | saves                     | allowed |
      | the owner             | adds phone numbers to     | refused |
      | customer A            | reads                     | refused |
      | customer A            | saves                     | refused |
      | staff of another shop | reads                     | refused |

  Scenario: Anything outside the shops is closed
    When "the owner" writes somewhere else in the database
    Then it is refused
