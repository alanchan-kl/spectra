@lanternreach @quality @layout @regression
Feature: Layout of the day
  As a player on a small phone
  I want the town, its people and every sheet to fit the screen
  So that nothing I need is cut off or too small to tap

  Background:
    Given I prefer reduced motion

  Scenario Outline: Every townsperson wears a name plate and none overlap, seed <seed>
    Given the next game is drawn from seed <seed>
    And I have started a new game
    When I begin the day
    Then my name plate reads "You", and Odo's and Pip's read their names
    And at least 8 name plates are shown and none overlap
    And the screen fits without sideways scroll
    And every control is at least 44px

    Examples: <seed>
      | seed |
      | 1    |
      | 42   |
      | 500  |

  Scenario: The morning card fits with Begin the day on screen
    Given the next game is drawn from seed 1
    When I start a new game
    Then the morning card is shown
    And the town has been drawn
    And the screen fits without sideways scroll
    And every control is at least 44px
    And nothing in the "event-card" section is cut off
    And the "begin-day" button is fully on screen

  Scenario: The longest morning card still fits
    Given my saved game is on day 2 of seed 4
    When I return to the game
    Then the morning card shows the "stranger" event
    And the screen fits without sideways scroll
    And every control is at least 44px
    And nothing in the "event-card" section is cut off
    And the "begin-day" button is fully on screen

  Scenario: The town fits once the day has begun
    Given the next game is drawn from seed 1
    And I have started a new game
    When I begin the day
    Then the screen fits without sideways scroll
    And every control is at least 44px

  Scenario: Every townsperson's dialogue fits with its buttons on screen
    Given the next game is drawn from seed 1
    And I have started a new game
    And I have begun the day
    When I talk to everyone in turn, leaving each time
    Then every screen I passed through fitted

  Scenario: Dialogues with a hint fit, with nothing cut off
    Given the next game is drawn from seed 4
    And I have started a new game
    And I have begun the day
    When I talk to Nell, Mags and Odo in turn, leaving each time
    Then every screen I passed through fitted

  Scenario: The day's hint is still given after those dialogues
    Given the next game is drawn from seed 4
    And I have started a new game
    And I have begun the day
    And I have talked to Nell, Mags and Odo in turn, leaving each time
    When I talk to Nell
    Then Nell's hint from the engine is shown

  Scenario: The in-game menu fits with Start over on screen
    Given the next game is drawn from seed 1
    And I have started a new game
    And I have begun the day
    When I open the menu
    Then the "start-over" button is visible
    And the screen fits without sideways scroll
    And every control is at least 44px
    And the "start-over" button is fully on screen

  Scenario: On day 4 the dialogue with every card unlocked still fits
    Given I am following the "truth" run
    And I have started a new game
    And I have played day 1
    And I have played day 2
    And I have played day 3
    And I have begun the day
    When I talk to Bram
    Then I am offered the "t-nights" card
    And the screen fits without sideways scroll
    And every control is at least 44px
    And the "whisper" button is fully on screen

  Scenario: The fully written notebook fits with Close on screen
    Given my saved game is a mid-game with every notebook page written
    And I have returned to the game
    When I open the notebook
    Then the screen fits without sideways scroll
    And every control is at least 44px
    And nothing in the "notebook" section is cut off
    And the "close-notebook" button is fully on screen
    And the notebook lists 7 hints

  Scenario: The fully written notebook closes
    Given my saved game is a mid-game with every notebook page written
    And I have returned to the game
    And I have opened the notebook
    When I close the notebook
    Then the notebook is closed

  Scenario: A day with Pip ill fits, with seven people to tap
    Given my saved game is on day 3 of seed 4, with the day begun
    When I return to the game
    Then everyone but Pip can be talked to
    And the screen fits without sideways scroll
    And every control is at least 44px

  Scenario: The open dialogue sits above the town
    Given the next game is drawn from seed 42
    And I have started a new game
    And I have begun the day
    When I talk to Pip
    Then no name plate or tap target shows through the dialogue
