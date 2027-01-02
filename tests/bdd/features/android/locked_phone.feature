@android
Feature: Ringing on a locked Android phone
  Runs on Android emulators in GitHub Actions (.github/workflows/android-ring.yml). The staff page is open in the
  phone's own Chrome, and nothing watches it from outside while the phone is locked. This is plain Android: it says
  nothing about the extra battery saving that Xiaomi, Vivo, Oppo and Realme add, nor how loud the ring is.

  Background:
    Given the Android phone has the shop open for orders

  Scenario: Locked for a short time
    When the phone is locked
    And the customer orders "1 egg bajji"
    Then the phone rings within 30 seconds

  @long
  Scenario: Locked, off the charger and in Android's deep sleep
    When the phone is locked
    And the phone is left in deep sleep
    Then the shop stayed open to customers all the time
    When the customer orders "1 egg bajji"
    Then the phone rings within 30 seconds

  Scenario: Battery saver is on
    When battery saver is turned on
    And the phone is locked
    And the phone is left in deep sleep
    Then the shop stayed open to customers all the time
    When the customer orders "1 egg bajji"
    Then the phone rings within 30 seconds

  Scenario: Another app is in front
    When the staff go to another app
    And the phone is locked
    And the phone is left in deep sleep
    Then the shop stayed open to customers all the time
    When the customer orders "1 egg bajji"
    Then the phone rings within 30 seconds

  Scenario: After answering a phone call
    When the staff answer a phone call and hang up
    And the phone is locked
    And the phone is left in deep sleep
    Then the shop stayed open to customers all the time
    When the customer orders "1 egg bajji"
    Then the phone rings within 30 seconds

  Scenario: The browser is closed, so customers must not be able to order
    When the browser is closed completely
    Then within 6 minutes the customer sees "The shop is not connected right now"

  Scenario: Comparison without the quiet sound
    When the quiet sound is taken away
    And the phone is locked
    And the phone is left in deep sleep
    And the customer orders "1 egg bajji"
    Then the phone is asked whether it rang
