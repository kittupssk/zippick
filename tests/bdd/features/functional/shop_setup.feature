@practice
Feature: Setting up a new shop
  The set-up screen turns a menu into the Excel file that opens a shop.

  Background:
    Given the owner is on the set-up screen

  Scenario Outline: "<name>" gets the short address "<short>"
    When the owner types the shop name "<name>"
    Then the shop's address ends with "<short>"

    Examples:
      | name                     | short  |
      | Sri Balaji Bujji Center  | sbbc   |
      | SriBalajiBujjiCenter     | sbbc   |
      | Kittu                    | kittu  |

  Scenario: A menu pasted from WhatsApp
    When the owner pastes this menu:
      """
      Idli 40
      Masala Dosa - 70
      Puri 55/-
      Tea ₹15
      """
    Then 4 items are ready

  Scenario: Lines with mistakes are listed, not dropped silently
    When the owner pastes this menu:
      """
      Idli 40
      Vada
      Idli 45
      Puri 0
      """
    Then 1 item is ready
    And the owner sees "Vada (no valid price)"
    And the owner sees "Idli (listed twice)"
    And the owner sees "Puri (no valid price)"

  Scenario Outline: The short name "<code>" cannot be used
    Given the owner has pasted a menu for "Test Shop"
    When the owner asks for the short name "<code>" and downloads the file
    Then the owner sees "Use 2 to 20 letters or numbers for the short name."

    Examples:
      | code   |
      | assets |
      | tests  |
      | a      |

  Scenario: The downloaded file opens a working shop
    Given the owner has pasted a menu for "Test Shop"
    When the owner downloads the shop file
    Then the file is called "ts.xlsx"
    And the page builder accepts it

  Scenario: An address with capital letters finds the shop
    When a customer opens the address "BCD/"
    Then the page address ends with "/bcd/"

  Scenario: An address that does not exist
    When a customer opens the address "nosuchshop"
    Then the visitor sees "We can't find that shop"
