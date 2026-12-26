@lanternreach @quality @offline @regression
Feature: Installable app
  As a player on a phone
  I want to add the game to my home screen
  So that it opens like an app

  Background:
    Given I prefer reduced motion

  Scenario: The game is installable
    When I open the game
    Then a service worker is active
    And the manifest names "Lanternreach" as a standalone app
    And the manifest has 192x192 and 512x512 icons
