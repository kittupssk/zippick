@live
Feature: Vendors register their own shop
  A vendor signs in with Google and applies. The ZipPick admin checks and approves. The shop's page then opens by itself.

  @smoke
  Scenario: From application to the first order
    Given a vendor has applied
    When the admin approves the shop
    Then the vendor sees "is approved"
    When the vendor opens the new shop for orders
    And the customer orders "2 mirchi bajji"
    Then the staff see token 1 with "2 Mirchi Bajji" and a total of ₹100
    When the staff press "Accept" on token 1
    Then the customer sees "Accepted. Collect"

  Scenario: Nothing is open before approval
    Given a vendor has applied
    Then the vendor sees "Application sent"
    And the shop's address shows "We can't find that shop"

  Scenario: The FSSAI number must be checked before approving
    Given a vendor has applied
    Then the admin cannot approve the shop yet
    When the admin ticks that the FSSAI number was checked
    Then the admin can approve the shop

  Scenario: Sent back, corrected and sent again
    Given a vendor has applied
    When the admin asks for the change "Please use the name on your certificate."
    Then the vendor sees "Please use the name on your certificate."
    When the vendor presses "Change my application"
    And the vendor fills in "area" with "Miyapur, Hyderabad"
    And the vendor presses "Send again"
    Then the vendor sees "Application sent"
    And the admin sees "Miyapur, Hyderabad" on the application

  Scenario: The vendor changes the application while the admin is looking at it
    Given a vendor has applied
    And the admin ticks that the FSSAI number was checked
    When the application changes just before the admin approves it
    Then the approval is refused because the application changed
    And the shop's address shows "We can't find that shop"

  Scenario Outline: Application refused when <problem>
    Given a vendor is filling in the application
    When the vendor fills in "<field>" with "<value>"
    And the vendor presses "Send for approval"
    Then the vendor sees "<message>"
    And nothing was sent

    Examples:
      | problem                       | field  | value         | message                                       |
      | the shop has no name          | name   |               | Please enter your shop name.                  |
      | the short name is reserved    | code   | admin         | cannot be a word that ZipPick uses itself     |
      | the short name is too short   | code   | a             | needs 2 to 20 letters or numbers              |
      | a file shop has that name     | code   | bcd           | That short name is taken.                     |
      | there is no area              | area   |               | Please enter your area and city.              |
      | the FSSAI number is short     | fssai  | 1234567890123 | The FSSAI number has 14 digits.               |
      | there is no contact name      | person |               | Please enter your name.                       |
      | the mobile number is wrong    | phone  | 12345         | Please enter a 10-digit mobile number.        |
      | the limit is zero             | cap    | 0             | must be a number from 1 to 50                 |
      | the limit is not a number     | cap    | ab            | must be a number from 1 to 50                 |
      | an item has no price          | p0     |               | needs a price between ₹1 and ₹10,000          |
      | an item has a negative price  | p0     | -5            | needs a price between ₹1 and ₹10,000          |
      | an item has no name           | n0     |               | Item 1 has no name.                           |
      | an item is listed twice       | n1     | mirchi bajji  | is listed twice.                              |

  Scenario: The shop cannot close before it opens
    Given a vendor is filling in the application
    When the vendor chooses "9:00 PM" for "open" and "6:00 PM" for "close"
    And the vendor presses "Send for approval"
    Then the vendor sees "The closing time must be later than the first pickup."
    And nothing was sent

  Scenario: A short name that another approved shop uses
    Given another vendor's shop already uses the short name
    And a vendor is filling in the application
    When the vendor presses "Send for approval"
    Then the vendor sees "That short name is taken. Please choose another."

  Scenario: Three ways to add a menu
    Given a vendor is filling in the application
    When the vendor removes every item
    And the vendor pastes the menu "Tea 15, Vada, Coffee 20"
    Then the vendor's menu has 2 items
    And the vendor sees "Vada (no valid price)"
    When the vendor ticks "Idli (4 pcs)" on the ready menu
    Then the vendor's menu has 3 items
    When the vendor presses "Add one item"
    Then the vendor's menu has 4 items

  Scenario: A refresh does not lose what was typed
    Given a vendor is filling in the application
    When the vendor fills in "area" with "Kukatpally, Hyderabad"
    And the vendor refreshes the page
    Then the vendor's "area" box holds "Kukatpally, Hyderabad"
    And the vendor's menu has 2 items

  Scenario: Withdrawing an application
    Given a vendor has applied
    When the vendor presses "Withdraw it"
    Then the vendor sees "Press Withdraw it again to confirm."
    When the vendor presses "Withdraw it"
    Then the vendor sees "Send for approval"
    And the application is deleted

  Scenario: The owner changes the menu and hours
    Given a vendor's shop is approved
    When the vendor presses "Change my shop"
    And the vendor fills in "p0" with "65"
    And the vendor presses "Save changes"
    Then the vendor sees "is approved"
    And the shop's address shows the first price as 65

  Scenario: Switching a shop off and on
    Given a vendor's shop is approved
    When the admin switches the shop off
    Then the shop's address shows "We can't find that shop"
    And the vendor sees "is switched off"
    When the admin switches the shop on
    Then the vendor sees "is approved"

  Scenario: Switching a shop off signs its staff out of orders
    Given a vendor's shop is approved
    And the vendor opens the new shop for orders
    When the admin switches the shop off
    Then the shop's staff cannot open orders any more

  Scenario: Making a shop live removes the test notice
    Given a vendor's shop is approved
    Then the shop's address shows "Test page."
    When the admin makes the shop live
    Then the shop's address does not show "Test page."

  Scenario: The staff page remembers its shop
    Given a vendor's shop is approved
    And the vendor opens the new shop for orders
    When the staff open the plain staff address
    Then the staff see "Taking orders"

  Scenario Outline: The <page> page is accessible and fits a small phone
    Given a vendor has applied
    When the <page> page is opened on a small phone
    Then nothing sticks out of that page
    And there are no serious accessibility problems

    Examples:
      | page                 |
      | vendor status        |
      | vendor form          |
      | admin                |
