@lanternreach @town @visual @regression @slow @only-390
Feature: Prop effects
  As a player
  I want every prop to answer with its own little effect
  So that the town rewards curiosity

  Background:
    Given the game clock is under test control

  Scenario: Each prop answers with its own effect
    Given the next game is drawn from seed 1
    And I have started a new game
    And the town has been drawn
    And I have begun the day and the clock is paused
    When I tap each prop in turn, photographing its effect, then make the wish
    Then 6 pictures of the effects are attached

  Scenario: A lamp flares on the darkest day
    Given my saved game is the first day the engine draws "storm"
    And I have returned to the game, with the town drawn
    And I have begun the day and the clock is paused
    When I tap "lamp-3", photographing its effect after 200 ms
    Then 1 picture of the effect is attached
