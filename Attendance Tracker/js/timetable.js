/**
 * ==========================================================================
 * IIT BHU Attendance Tracker - Timetable Engine (timetable.js)
 * ==========================================================================
 */

const TimetableEngine = {
  DAYS: ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
  DAY_NAMES: {
    sunday: 'Sunday',
    monday: 'Monday',
    tuesday: 'Tuesday',
    wednesday: 'Wednesday',
    thursday: 'Thursday',
    friday: 'Friday',
    saturday: 'Saturday'
  },

  /**
   * Get current day of week key
   */
  getCurrentDay() {
    const dayIndex = new Date().getDay();
    return this.DAYS[dayIndex];
  },

  /**
   * Get formatted display string for today (e.g. "Wednesday, 19 Aug 2026")
   */
  getFormattedToday() {
    const now = new Date();
    const options = { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' };
    return now.toLocaleDateString('en-IN', options);
  },

  /**
   * Get timetable slots for a specific day, sorted by start time
   */
  getSlotsForDay(dayKey) {
    const timetable = StorageManager.getTimetable();
    const daySlots = timetable.filter(slot => slot.day === dayKey.toLowerCase());
    
    // Sort chronologically by start time
    return daySlots.sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
  },

  /**
   * Check if a timetable slot has already been logged today
   */
  getTodayLogForSlot(slotId, subjectId) {
    const todayDateStr = new Date().toLocaleDateString('en-CA');
    const logs = StorageManager.getLogs();
    
    return logs.find(log => 
      log.date === todayDateStr && 
      (log.slotId === slotId || (slotId === undefined && log.subjectId === subjectId))
    );
  },

  /**
   * Mark attendance for a slot/subject
   */
  markAttendance(subjectId, slotId, action, notes = '') {
    const subject = StorageManager.getSubjectById(subjectId);
    if (!subject) return { success: false, error: 'Course not found' };

    const settings = StorageManager.getSettings();
    let deltaAttended = 0;
    let deltaTotal = 0;

    switch (action) {
      case 'present':
        deltaAttended = 1;
        deltaTotal = 1;
        break;
      case 'absent':
        deltaAttended = 0;
        deltaTotal = 1;
        break;
      case 'od':
        if (settings.odPolicy === 'attended') {
          deltaAttended = 1;
          deltaTotal = 1;
        } else {
          // Excused: does not alter total or attended
          deltaAttended = 0;
          deltaTotal = 0;
        }
        break;
      case 'cancelled':
        deltaAttended = 0;
        deltaTotal = 0;
        break;
      default:
        return { success: false, error: 'Invalid action' };
    }

    // Update subject counters
    const newAttended = Math.max(0, (subject.attended || 0) + deltaAttended);
    const newTotal = Math.max(0, (subject.total || 0) + deltaTotal);

    StorageManager.saveSubject({
      ...subject,
      attended: newAttended,
      total: newTotal
    });

    // Create log entry
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const dateStr = now.toLocaleDateString('en-CA');

    const logEntry = StorageManager.addLog({
      date: dateStr,
      time: timeStr,
      subjectId: subject.id,
      subjectCode: subject.code,
      slotId: slotId || null,
      action: action,
      deltaAttended,
      deltaTotal,
      notes: notes || (action === 'od' ? 'On-Duty / Exemption' : '')
    });

    return {
      success: true,
      log: logEntry,
      newAttended,
      newTotal
    };
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = TimetableEngine;
}
