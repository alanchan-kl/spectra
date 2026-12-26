@lanternreach @day @regression
Feature: Morning stroll
  As a player
  I want people to walk to their spots before I can tap them
  So that I never tap someone mid-stride

  Background:
    Given the next game is drawn from seed 4
    And I have started a new game

  Scenario: People can be tapped only once the stroll is over
    Given the town has been drawn with nobody walking
    And I am watching who can be tapped during the stroll
    When I begin the day without waiting
    Then people walk to their spots
    And nobody can be talked to yet
    And once the stroll is over, nobody could be tapped while walking
    And every tap target sits where its person stands on day 1

  Scenario: A reload after beginning puts people at their spots at once
    Given I have begun the day
    When I return to the game
    Then the town has been drawn with nobody walking
    And every tap target sits where its person stands on day 1
