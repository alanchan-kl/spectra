@lanternreach @town @visual @regression
Feature: Event scenes
  As a player
  I want the square to show each morning's event and this game's own dressing
  So that every day and every game looks different

  Background:
    Given I prefer reduced motion

  Scenario Outline: The <event> morning shows the engine's event and the seed's dressing
    Given my saved game is the first day the engine draws "<event>"
    And I have returned to the game, with the town drawn
    When I begin the day
    Then the town shows the "<event>" event, as the engine decides
    And the town shows the seed's dressing
    And a picture of the town is attached

    Examples: <event>
      | event    |
      | calm     |
      | market   |
      | storm    |
      | pip-ill  |
      | patrol   |
      | stranger |
      | quiet    |
      | moved-up |

  Scenario Outline: Before the day begins, the <event> morning still shows a calm square
    Given my saved game is the first day the engine draws "<event>"
    When I return to the game
    Then the town has been drawn
    And the town shows the seed's dressing
    And the town shows the "calm" event

    Examples: <event>
      | event    |
      | market   |
      | storm    |
      | pip-ill  |
      | patrol   |
      | stranger |
      | quiet    |
      | moved-up |

  Scenario: The storm carries into that night
    Given my saved game is the night after a whisper on the first storm day
    When I return to the game
    Then the night screen is shown
    And the town shows the "storm" event
    And a picture of the town is attached

  Scenario: A dressing-heavy seed shows all its dressing
    Given my saved game is a new game on the first seed with 5 or more dressings, the cat among them
    And I have returned to the game, with the town drawn
    When I begin the day
    Then the town shows the seed's dressing
    And a picture of the town is attached

  Scenario: With reduced motion, Bram stands still at his first patrol stop
    Given my saved game is the first day the engine draws "patrol"
    And I have returned to the game, with the town drawn
    When I begin the day
    Then Bram is not walking his patrol
    And Bram's tap target sits over his first patrol stop
