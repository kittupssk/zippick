Feature: Privacy and secrets

  @practice
  Scenario: Phone numbers and names never go into a web address
    Given the shop is taking orders
    When the customer orders "1 egg bajji" and every web request is recorded
    Then no web address holds "9876543210" or "Asha"

  @practice @live
  Scenario: Daily summaries hold no customer details
    Given the shop is taking orders
    And there is a finished order from 31 days ago
    When the staff refresh the page
    Then the saved summaries do not hold "Old Customer" or "9000000001"

  @live
  Scenario: What anyone can read about the shop holds no customer details
    Given the shop is taking orders
    And the customer has ordered "1 egg bajji"
    Then the public shop data does not hold "9876543210" or "Asha"

  @practice
  Scenario: The customer page does not lead to the staff page
    Given the shop is taking orders
    Then the customer page has no link to the staff page

  @build
  Scenario: Only the finished pages are published
    When the real site is built
    Then the site holds no Excel files, tests, access rules or source code

  @build
  Scenario: No secret keys in the project
    Then no file in the project holds a private key, service account or access token
    And the Firebase settings hold only the public web fields

  @build
  Scenario: Pages ask search engines to stay away while in testing
    When the real site is built
    Then every shop page says "noindex"

  @build
  Scenario: A shop name in Excel cannot add code to the page
    Given a shop file where "Shop name" is "</script><script>hacked=1</script>"
    When the site is built
    Then the page holds the shop name only as text
