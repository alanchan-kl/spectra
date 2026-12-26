@lanternreach @journal @regression
Feature: Journal
  As a player
  I want a Journal of the secrets and endings I have found
  So that I can see what is left to discover

  Scenario Outline: A fresh Journal shows every secret and ending unfound, at <size>
    Given my screen is <size>
    And I have opened the title
    And I have opened the Journal
    When I open the Records tab
    Then all 4 secrets are unfound
    And all 4 endings are unseen
    And the page does not scroll sideways

    Examples: <size>
      | size    |
      | 360x640 |
      | 390x844 |

  Scenario Outline: Closing the Journal returns to the title, at <size>
    Given my screen is <size>
    And I have opened the title
    And I have opened the Journal
    When I close the Journal
    Then the Journal is closed
    And the "start-game" button is visible

    Examples: <size>
      | size    |
      | 360x640 |
      | 390x844 |

  Scenario: The Journal shows a recorded secret and ending
    Given my Journal records the "married" secret, the "truth" ending, best grade "S" and 1 game
    And I have opened the title
    And I have opened the Journal
    When I open the Records tab
    Then the "married" secret is found and no other is
    And the "truth" ending is seen and "caught" is not
    And the best grade reads "S"
    And the Journal counts 1 game played

  Scenario: Escape closes the Journal
    Given I have opened the title
    And I have opened the Journal
    When I press Escape
    Then the Journal is closed
    And the "start-game" button is visible

  Scenario: An old version 1.2 Journal counts no epilogues yet
    Given my Journal is from version 1.2, with the "married" secret and the "truth" ending
    And I have opened the title
    When I open the Journal
    Then the Epilogues tab reads "Epilogues 0/16"

  Scenario: An old version 1.2 Journal still shows its secrets and endings
    Given my Journal is from version 1.2, with the "married" secret and the "truth" ending
    And I have opened the title
    And I have opened the Journal
    When I open the Records tab
    Then the "married" secret is found
    And the "truth" ending is seen
