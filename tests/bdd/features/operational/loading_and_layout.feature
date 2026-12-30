Feature: Loading, layout and accessibility

  @practice
  Scenario: A refresh does not flash the closed screen
    Given the shop is taking orders
    When the staff refresh the page
    Then the staff page never showed "Not open yet"

  @live
  Scenario: A refresh does not flash the sign-in screen
    Given the shop is taking orders
    When the staff refresh the page
    Then the staff page never showed "Staff sign-in"

  @practice
  Scenario: Slow loading explains itself
    Given the shop's data never arrives
    When a customer opens the shop
    Then the visitor sees "Connecting to the shop"
    And after a while the visitor sees "This is taking longer than usual."

  @practice
  Scenario: Part of the page fails to load
    Given the ordering code cannot be downloaded
    When a customer opens the shop
    Then the visitor sees "Could not load. Check the internet and reload."

  @practice
  Scenario Outline: The <who> page fits a screen <width> pixels wide
    Given the shop is taking orders
    And the customer has ordered "2 mirchi bajji and 1 egg bajji"
    When the <who> screen is <width> pixels wide
    Then nothing sticks out of the <who> page

    Examples:
      | who      | width |
      | customer | 320   |
      | customer | 360   |
      | customer | 768   |
      | customer | 1280  |
      | staff    | 320   |
      | staff    | 360   |
      | staff    | 768   |
      | staff    | 1280  |

  @practice
  Scenario Outline: The <page> has no serious accessibility problems
    Given the shop is taking orders
    And the customer has ordered "1 egg bajji"
    When someone looks at the <page>
    Then there are no serious accessibility problems

    Examples:
      | page                  |
      | customer order        |
      | customer menu         |
      | customer details form |
      | staff orders          |
      | staff menu            |
      | staff summary         |

  @practice
  Scenario: An order that is ready is easy to read
    Given the shop is taking orders
    And the customer has ordered "1 egg bajji"
    And the staff press "Accept" on token 1
    And the staff press "Ready" on token 1
    And the customer sees "Ready now, come and collect"
    When someone looks at the customer order
    Then there are no serious accessibility problems

  @practice
  Scenario: Light is the default, even on a phone in dark mode
    Given the phones use dark mode
    And the shop is taking orders
    Then the customer page is light
    And the staff page is light

  @practice
  Scenario: Dark stays on after a refresh
    Given the shop is taking orders
    When the customer presses "Switch to dark colours"
    And the customer refreshes the page
    Then the customer page is dark

  @practice
  Scenario: The choice applies to every ZipPick page on that phone
    Given the shop is taking orders
    When the customer presses "Switch to dark colours"
    Then the staff page is dark
    When the customer presses "Switch to light colours"
    Then the customer page is light
    And the staff page is light

  @live
  Scenario: Another phone keeps its own colours
    Given the shop is taking orders
    When the customer presses "Switch to dark colours"
    Then the customer page is dark
    And the staff page is light

  @practice
  Scenario Outline: The <page> has no serious accessibility problems in dark colours
    Given the shop is taking orders
    And the customer has ordered "1 egg bajji"
    And the customer presses "Switch to dark colours"
    When someone looks at the <page>
    Then there are no serious accessibility problems

    Examples:
      | page                  |
      | customer order        |
      | customer menu         |
      | customer details form |
      | staff orders          |
      | staff menu            |
      | staff summary         |

  @practice
  Scenario: Only the staff page can be installed as an app
    Given the shop is taking orders
    Then the staff page can be installed as "Bujji Center Demo Staff"
    And the customer page cannot be installed

  @practice
  Scenario Outline: The <page> page shows the ZipPick icon
    When a customer opens the address "<address>"
    Then the page's icon can be downloaded

    Examples:
      | page     | address    |
      | set-up   |            |
      | customer | bcd/       |
      | staff    | bcd/staff/ |

  @practice
  Scenario: Every icon of the staff app can be downloaded
    When a customer opens the address "bcd/staff/"
    Then every icon in the staff app's install file can be downloaded at its stated size
