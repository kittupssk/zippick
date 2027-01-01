Feature: Who can apply, approve and change shops

  @live
  Scenario: The admin page is closed to everyone else
    Given a vendor has applied
    When the vendor's account opens the admin page
    Then the admin page says "This account is not an admin"

  @live
  Scenario: Harmful text from a vendor never runs
    Given a shop page whose name, menu and hours hold harmful text
    When a customer opens that shop and its menu
    Then the harmful text is only shown as text

  @live
  Scenario: A vendor's private details are not on the public page
    Given a vendor's shop is approved
    Then the public shop page does not hold the vendor's name, number or email

  @rules
  Scenario: A correct application is allowed
    Given the database is ready for vendors
    When "vendor A" applies
    Then it is allowed

  @rules
  Scenario Outline: An application with <problem> is refused
    Given the database is ready for vendors
    When "vendor A" applies with "<field>" as <value>
    Then it is refused

    Examples:
      | problem                 | field  | value              |
      | its own approval        | st     | "approved"         |
      | another person's email  | email  | "someone@example.com" |
      | another person's id     | uid    | "other"            |
      | a short licence number  | fssai  | "123"              |
      | a wrong phone number    | phone  | "12345"            |
      | a bad short name        | code   | "../admin"         |
      | capital letters in it   | code   | "ABC"              |
      | a huge limit            | cap    | 1000               |
      | hours that run backward | close  | 600                |
      | an extra field          | admin  | true               |
      | a made-up date          | at     | 0                  |
      | no shop name            | name   | ""                 |

  @rules
  Scenario: An account without a verified email cannot apply
    Given the database is ready for vendors
    When "customer A" applies
    Then it is refused

  @rules
  Scenario Outline: <who> <action>: <result>
    Given the database is ready for vendors
    And "vendor A" has an application waiting
    When "<who>" <action>
    Then it is <result>

    Examples:
      | who       | action                          | result  |
      | vendor A  | reads vendor A's application    | allowed |
      | the admin | reads vendor A's application    | allowed |
      | vendor B  | reads vendor A's application    | refused |
      | customer A | reads vendor A's application   | refused |
      | the admin | lists every application         | allowed |
      | vendor A  | lists every application         | refused |
      | the admin | approves vendor A               | allowed |
      | vendor A  | approves vendor A               | refused |
      | vendor B  | approves vendor A               | refused |
      | the admin | changes vendor A's phone number | refused |
      | vendor A  | creates a shop page             | refused |
      | the admin | creates a shop page             | allowed |
      | vendor A  | makes vendor A an admin         | refused |
      | the admin | makes vendor A an admin         | refused |
      | vendor A  | adds vendor A as staff          | refused |
      | the admin | adds vendor A as staff          | allowed |
      | vendor A  | withdraws the application       | allowed |
      | vendor B  | withdraws the application       | refused |

  @rules
  Scenario Outline: After approval, <who> <action>: <result>
    Given the database is ready for vendors
    And vendor A's shop is approved
    When "<who>" <action>
    Then it is <result>

    Examples:
      | who        | action                            | result  |
      | customer A | reads the shop page               | allowed |
      | vendor A   | changes the menu                  | allowed |
      | vendor B   | changes the menu                  | refused |
      | customer A | changes the menu                  | refused |
      | vendor A   | changes the shop's name           | refused |
      | vendor A   | changes the shop's licence number | refused |
      | vendor A   | makes the shop live               | refused |
      | the admin  | makes the shop live               | allowed |
      | vendor A   | sends the application again       | refused |
      | vendor A   | withdraws the application         | refused |
      | customer A | lists every shop page             | refused |

  @rules
  Scenario: A switched-off shop is hidden, and its owner cannot switch it on
    Given the database is ready for vendors
    And vendor A's shop is approved
    And the admin has switched the shop off
    When "customer A" reads the shop page
    Then it is refused
    When "vendor A" switches the shop on
    Then it is refused
    When "vendor A" changes the menu
    Then it is refused
