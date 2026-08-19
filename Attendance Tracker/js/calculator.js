/**
 * ==========================================================================
 * IIT BHU Attendance Tracker - Core Attendance Math Engine (calculator.js)
 * ==========================================================================
 */

const AttendanceCalculator = {
  /**
   * Calculate precise attendance percentage
   * @param {number} attended - Total classes attended
   * @param {number} total - Total classes conducted
   * @returns {number} Percentage (0 - 100) rounded to 1 decimal place
   */
  calculatePercentage(attended, total) {
    if (!total || total <= 0) return 0;
    if (attended <= 0) return 0;
    const pct = (attended / total) * 100;
    return Math.min(100, Math.round(pct * 10) / 10);
  },

  /**
   * Calculate 75% rule (or custom target) bunk/recovery metrics
   * @param {number} attended - Attended count
   * @param {number} total - Total count
   * @param {number} target - Target percentage (default 75)
   * @returns {Object} Metric breakdown
   */
  getBunkStatus(attended, total, target = 75) {
    const targetRatio = target / 100;
    
    if (!total || total <= 0) {
      return {
        percentage: 0,
        status: 'no-data',
        safeBunks: 0,
        neededClasses: 0,
        message: 'No classes recorded yet',
        shortMessage: 'No classes',
        color: 'var(--text-muted)',
        badgeClass: 'no-data'
      };
    }

    const pct = this.calculatePercentage(attended, total);

    if (pct >= target) {
      // Safe Bunk Formula: (Attended - Target * Total) / Target
      const safeBunks = Math.floor((attended - targetRatio * total) / targetRatio);
      
      let status = 'safe';
      let color = 'var(--color-safe)';
      let message = '';
      let shortMessage = '';

      if (safeBunks > 0) {
        message = `You can safely bunk ${safeBunks} more class${safeBunks > 1 ? 'es' : ''} to stay ≥ ${target}%`;
        shortMessage = `Bunk ${safeBunks} class${safeBunks > 1 ? 'es' : ''}`;
        status = pct >= 80 ? 'safe' : 'warning';
        color = pct >= 80 ? 'var(--color-safe)' : 'var(--color-warning)';
      } else {
        message = `On the verge! Don't bunk; attend next lecture to maintain ${target}%`;
        shortMessage = `0 bunks left`;
        status = 'warning';
        color = 'var(--color-warning)';
      }

      return {
        percentage: pct,
        status,
        safeBunks: Math.max(0, safeBunks),
        neededClasses: 0,
        message,
        shortMessage,
        color,
        badgeClass: status
      };
    } else {
      // Recovery Formula: (Target * Total - Attended) / (1 - Target)
      const needed = Math.ceil((targetRatio * total - attended) / (1 - targetRatio));
      const neededClasses = Math.max(1, needed);

      return {
        percentage: pct,
        status: 'danger',
        safeBunks: 0,
        neededClasses,
        message: `Attend next ${neededClasses} consecutive class${neededClasses > 1 ? 'es' : ''} to reach ${target}%`,
        shortMessage: `Need +${neededClasses} classes`,
        color: 'var(--color-danger)',
        badgeClass: 'danger'
      };
    }
  },

  /**
   * Interactive What-If simulation engine
   * @param {number} currentAttended
   * @param {number} currentTotal
   * @param {number} willAttend - Future classes student intends to attend
   * @param {number} willBunk - Future classes student intends to skip
   * @param {number} target - Minimum target (default 75)
   */
  simulate(currentAttended, currentTotal, willAttend = 0, willBunk = 0, target = 75) {
    const newAttended = currentAttended + willAttend;
    const newTotal = currentTotal + willAttend + willBunk;
    
    const currentStatus = this.getBunkStatus(currentAttended, currentTotal, target);
    const projectedStatus = this.getBunkStatus(newAttended, newTotal, target);
    
    const deltaPct = Math.round((projectedStatus.percentage - currentStatus.percentage) * 10) / 10;

    return {
      currentAttended,
      currentTotal,
      currentPct: currentStatus.percentage,
      newAttended,
      newTotal,
      newPct: projectedStatus.percentage,
      deltaPct,
      projectedStatus
    };
  },

  /**
   * Forecast semester trajectory given end date and weekly class frequency
   */
  forecastSemester(attended, total, target = 75, weeksRemaining = 6, classesPerWeek = 4) {
    const remainingClasses = Math.max(0, weeksRemaining * classesPerWeek);
    const projectedTotalSemester = total + remainingClasses;
    
    // Total classes student MUST attend in whole semester to hit target
    const targetRatio = target / 100;
    const minTotalAttendedRequired = Math.ceil(projectedTotalSemester * targetRatio);
    
    // How many more classes the student MUST attend out of remaining
    const remainingToAttend = Math.max(0, minTotalAttendedRequired - attended);
    
    // Maximum bunks allowed for the rest of the semester
    const maxFutureBunksAllowed = Math.max(0, remainingClasses - remainingToAttend);

    return {
      remainingClasses,
      projectedTotalSemester,
      minTotalAttendedRequired,
      remainingToAttend,
      maxFutureBunksAllowed,
      achievable: remainingToAttend <= remainingClasses
    };
  },

  /**
   * Aggregate statistics across all courses
   */
  calculateAggregate(subjects = []) {
    if (!subjects || subjects.length === 0) {
      return {
        totalSubjects: 0,
        totalAttended: 0,
        totalConducted: 0,
        overallPercentage: 0,
        safeCount: 0,
        warningCount: 0,
        dangerCount: 0,
        totalSafeBunks: 0
      };
    }

    let totalAttended = 0;
    let totalConducted = 0;
    let safeCount = 0;
    let warningCount = 0;
    let dangerCount = 0;
    let totalSafeBunks = 0;

    subjects.forEach(sub => {
      const a = Number(sub.attended) || 0;
      const t = Number(sub.total) || 0;
      const target = Number(sub.target) || 75;

      totalAttended += a;
      totalConducted += t;

      const status = this.getBunkStatus(a, t, target);
      if (status.status === 'safe') {
        safeCount++;
        totalSafeBunks += status.safeBunks;
      } else if (status.status === 'warning') {
        warningCount++;
        totalSafeBunks += status.safeBunks;
      } else if (status.status === 'danger') {
        dangerCount++;
      }
    });

    const overallPercentage = this.calculatePercentage(totalAttended, totalConducted);

    return {
      totalSubjects: subjects.length,
      totalAttended,
      totalConducted,
      overallPercentage,
      safeCount,
      warningCount,
      dangerCount,
      totalSafeBunks
    };
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = AttendanceCalculator;
}
