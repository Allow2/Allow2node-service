'use strict';

/**
 * Represents the permission state of a single activity from a check result.
 */
class Activity {
  /**
   * @param {number} id Activity ID.
   * @param {string} name Activity display name.
   * @param {boolean} allowed Whether this activity is currently allowed.
   * @param {number} remaining Remaining seconds for this activity.
   * @param {boolean} banned Whether this activity is banned.
   * @param {boolean} timeBlockAllowed Whether the current time block allows this activity.
   */
  constructor(id, name, allowed, remaining, banned, timeBlockAllowed) {
    this.id = id;
    this.name = name;
    this.allowed = allowed;
    this.remaining = remaining;
    this.banned = banned;
    this.timeBlockAllowed = timeBlockAllowed;
  }

  /**
   * Create from a single activity entry in the API check response.
   *
   * @param {Object} data Raw activity data from API.
   * @returns {Activity}
   */
  static fromArray(data) {
    return new Activity(
      parseInt(data.id, 10),
      String(data.activity || data.name || ''),
      Boolean(data.allowed || false),
      parseInt(data.remaining || 0, 10),
      Boolean(data.banned || false),
      Boolean(
        data.timeblock !== undefined ? data.timeblock :
        data.timeBlockAllowed !== undefined ? data.timeBlockAllowed :
        true
      )
    );
  }
}

/** Screen Time activity ID -- master device-level switch. */
Activity.SCREEN_TIME = 8;

/** Gaming activity ID. */
Activity.GAMING = 3;

/** Internet activity ID. */
Activity.INTERNET = 1;

/** Social Media activity ID. */
Activity.SOCIAL = 6;

module.exports = Activity;
