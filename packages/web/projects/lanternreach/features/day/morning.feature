@lanternreach @day @regression
Feature: Morning
  As a player
  I want each day to open on its morning event card
  So that I know what today brings before anyone moves

  Background:
    Given I prefer reduced motion
    And the next game is drawn from seed 4

  Scenario: A day opens on its event card with nobody to talk to
    When I start a new game
    Then the morning card shows the "calm" event for day 1
    And nobody can be talked to yet
    And the save says the day has not begun

  Scenario: Beginning the day lets me talk to people
    Given I have started a new game
    When I begin the day
    Then the morning card is gone
    And Rosa can be talked to
    And the save says the day has begun

  Scenario: Reloading before beginning keeps the morning card
    Given I have started a new game
    When I return to the game
    Then the morning card is shown
    And nobody can be talked to yet
