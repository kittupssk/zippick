@build
Feature: Building shop pages from Excel
  One bad file stops the whole build, so a wrong price is never published.

  Scenario: A good file becomes a customer page and a staff page
    Given a correct shop file
    When the site is built
    Then the build works
    And the site has the pages "test1/index.html" and "test1/staff/index.html"

  Scenario Outline: The build stops when <problem>
    Given a shop file where "<setting>" is "<value>"
    When the site is built
    Then the build stops and says "<message>"

    Examples:
      | problem                          | setting        | value    | message                                        |
      | the shop has no name             | Shop name      |          | the Shop sheet has no shop name                |
      | the opening time is unclear      | Opens at       | 17       | Opens at should look like 5:00 PM              |
      | the opening hour does not exist  | Opens at       | 13:00 PM | Opens at should look like 5:00 PM              |
      | it closes before it opens        | Closes at      | 4:00 PM  | Closes at must be later than Opens at          |
      | orders arrive somewhere unknown  | Orders arrive on (ZipPick or WhatsApp) | Email | should be ZipPick or WhatsApp |

  Scenario Outline: The build stops when the menu has <problem>
    Given a shop file with the menu row "<item>" at "<price>"
    When the site is built
    Then the build stops and says "<message>"

    Examples:
      | problem            | item      | price  | message                    |
      | no price           | Tea       |        | row 3 (Tea)                |
      | a price of zero    | Tea       | 0      | row 3 (Tea)                |
      | a negative price   | Tea       | -5     | row 3 (Tea)                |
      | words as a price   | Tea       | ten    | row 3 (Tea)                |
      | a huge price       | Tea       | 10001  | row 3 (Tea)                |
      | the same item      | egg bajji | 60     | row 3 (egg bajji)          |
      | no item name       |           | 20     | row 3 (no name)            |

  Scenario Outline: A shop file cannot be called "<name>"
    Given a correct shop file called "<name>"
    When the site is built
    Then the build stops and says "file name must be 2 to 20 small letters or numbers"

    Examples:
      | name                  |
      | assets                |
      | Tea                   |
      | my shop               |
      | a                     |
      | abcdefghijklmnopqrstu |

  Scenario: A missing Menu sheet
    Given a shop file without a "Menu" sheet
    When the site is built
    Then the build stops and says "needs two sheets named Shop and Menu"

  Scenario: One bad file keeps every shop as it was
    Given a correct shop file
    And the site is built
    And a second shop file with a wrong price
    When the site is built
    Then the build stops and says "Nothing was changed."
    And the site has the pages "test1/index.html" and "test1/staff/index.html"

  Scenario: Removing a file removes the shop
    Given a correct shop file
    And the site is built
    When the file is removed
    And the site is built
    Then the site no longer has "test1/index.html"

  Scenario Outline: "<typed>" is read as <minutes> minutes after midnight
    Given a shop file where "Opens at" is "<typed>"
    When the site is built
    Then the shop opens at minute <minutes>

    Examples:
      | typed   | minutes |
      | 5:30 PM | 1050    |
      | 5 pm    | 1020    |
      | 12:00 PM | 720    |
      | 12:15 am | 15     |
      | 9.30 AM | 570     |
