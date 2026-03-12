'use strict';

/**
 * Represents a day type in the Allow2 system (e.g., School Day, Weekend, Holiday).
 */
class DayType {
  /**
   * @param {number} id Day type ID.
   * @param {string} name Day type display name.
   */
  constructor(id, name) {
    this.id = id;
    this.name = name;
  }

  /**
   * Create from API response data.
   *
   * @param {Object} data Raw day type data.
   * @returns {DayType}
   */
  static fromArray(data) {
    return new DayType(
      parseInt(data.id, 10),
      String(data.name)
    );
  }
}

module.exports = DayType;
