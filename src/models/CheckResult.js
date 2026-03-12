'use strict';

var Activity = require('./Activity');
var DayType = require('./DayType');

/**
 * Result of a permission check from the Allow2 service API.
 *
 * Contains the overall allowed status, per-activity breakdown,
 * and current/upcoming day type information.
 */
class CheckResult {
  /**
   * @param {boolean} allowed Whether the child is globally allowed right now.
   * @param {Activity[]} activities Per-activity permission breakdown.
   * @param {DayType|null} todayDayType The current day type.
   * @param {DayType|null} tomorrowDayType The upcoming day type (if provided).
   * @param {Object} [raw={}] The raw API response for advanced use.
   */
  constructor(allowed, activities, todayDayType, tomorrowDayType, raw) {
    this.allowed = allowed;
    this.activities = activities;
    this.todayDayType = todayDayType || null;
    this.tomorrowDayType = tomorrowDayType || null;
    this.raw = raw || {};
  }

  /**
   * Get a specific activity by ID, or null if not present.
   *
   * @param {number} activityId
   * @returns {Activity|null}
   */
  getActivity(activityId) {
    for (var i = 0; i < this.activities.length; i++) {
      if (this.activities[i].id === activityId) {
        return this.activities[i];
      }
    }
    return null;
  }

  /**
   * Check whether a specific activity is allowed.
   *
   * @param {number} activityId
   * @returns {boolean}
   */
  isActivityAllowed(activityId) {
    var activity = this.getActivity(activityId);
    return activity !== null && activity.allowed;
  }

  /**
   * Get remaining seconds for a specific activity.
   *
   * @param {number} activityId
   * @returns {number}
   */
  getRemainingSeconds(activityId) {
    var activity = this.getActivity(activityId);
    return activity !== null ? activity.remaining : 0;
  }

  /**
   * Build from the raw API response.
   *
   * @param {Object} response The decoded JSON response from /serviceapi/check.
   * @returns {CheckResult}
   */
  static fromApiResponse(response) {
    var activities = [];
    var rawActivities = response.activities || [];

    for (var i = 0; i < rawActivities.length; i++) {
      activities.push(Activity.fromArray(rawActivities[i]));
    }

    var todayDayType = null;
    if (response.dayType) {
      todayDayType = DayType.fromArray(response.dayType);
    } else if (response.today) {
      todayDayType = DayType.fromArray(response.today);
    }

    var tomorrowDayType = null;
    if (response.tomorrowDayType) {
      tomorrowDayType = DayType.fromArray(response.tomorrowDayType);
    } else if (response.tomorrow) {
      tomorrowDayType = DayType.fromArray(response.tomorrow);
    }

    // Global "allowed" is true only if ALL activities are allowed
    var allowed = true;
    for (var j = 0; j < activities.length; j++) {
      if (!activities[j].allowed) {
        allowed = false;
        break;
      }
    }

    // Override with explicit server value if present
    if (response.allowed !== undefined) {
      allowed = Boolean(response.allowed);
    }

    return new CheckResult(
      allowed,
      activities,
      todayDayType,
      tomorrowDayType,
      response
    );
  }
}

module.exports = CheckResult;
