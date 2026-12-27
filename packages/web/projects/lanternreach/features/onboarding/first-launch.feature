@lanternreach @onboarding @regression
Feature: First launch
  As a new player
  I want to choose between a guided first game and the full game
  So that I learn the rules at my own pace

  Scenario: Show me around opens a guided first day
    Given I have never played before
    And the next game is drawn from seed 1
    When I choose "Show me around" on first launch
    Then I see only the doubt meter, aiming for "100% stops the wedding"
    And Wren introduces stage 1

  Scenario: Wren points at the person the guided game expects
    Given I have never played before
    And the next game is drawn from seed 1
    And I chose "Show me around" on first launch
    When I begin the day
    Then Wren points at exactly one person, the one the engine picks
    And the pointer hint is shown

  Scenario: The person Wren points at offers no lies
    Given I have never played before
    And the next game is drawn from seed 1
    And I chose "Show me around" on first launch
    And I have begun the day
    When I talk to the person Wren points at
    Then I am offered no lie cards

  Scenario: A reload keeps the guided game, its meter and its pointer
    Given I have never played before
    And the next game is drawn from seed 1
    And I chose "Show me around" on first launch
    And I have begun the day
    When I return to the game
    Then I see only the doubt meter, aiming for "100% stops the wedding"
    And Wren still points at the person the engine picks
    And my path is saved as guided stage 1

  Scenario: I know the way opens the full game with no introduction
    Given I have never played before
    And the next game is drawn from seed 1
    When I choose "I know the way" on first launch
    Then I see the suspicion meter
    And there is no doubt goal
    And Wren gives no introduction

  Scenario: A player who has finished games before is never asked
    Given I have not chosen how to play yet
    But my Journal records 2 finished games
    And I open the game
    When I tap to begin
    Then the title screen is shown
    And the first-time question is not shown

  Scenario: A returning player's new game is the full game
    Given I have not chosen how to play yet
    But my Journal records 2 finished games
    When I start a new game
    Then I see the suspicion meter
    And there is no doubt goal

  Scenario: Switching the path in the menu leaves the current game guided
    Given I have never played before
    And the next game is drawn from seed 1
    And I chose "Show me around" on first launch
    When I switch the menu path from "Guided path" to "Full game"
    And I close the menu
    Then I see only the doubt meter, aiming for "100% stops the wedding"

  Scenario: Switching the path in the menu makes the next game full
    Given I have never played before
    And the next game is drawn from seed 1
    And I chose "Show me around" on first launch
    And I switched the menu path from "Guided path" to "Full game"
    When I start over from the menu
    And I start a new game from the title
    Then I see the suspicion meter
    And there is no doubt goal
