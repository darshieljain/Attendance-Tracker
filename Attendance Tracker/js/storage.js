/**
 * ==========================================================================
 * IIT BHU Attendance Tracker - Storage & State Persistence (storage.js)
 * ==========================================================================
 */

const StorageManager = {
  KEYS: {
    SUBJECTS: 'iitbhu_att_subjects',
    TIMETABLE: 'iitbhu_att_timetable',
    LOGS: 'iitbhu_att_logs',
    SETTINGS: 'iitbhu_att_settings'
  },

  /**
   * Default Application Settings
   */
  getDefaultSettings() {
    return {
      odPolicy: 'attended', // 'attended' (+1 Attended, +1 Total) or 'excused' (no change)
      defaultTarget: 75,
      soundEnabled: true,
      semesterEndDate: '2026-11-30'
    };
  },

  /**
   * Get all courses/subjects
   */
  getSubjects() {
    const raw = localStorage.getItem(this.KEYS.SUBJECTS);
    if (!raw) return [];
    try {
      return JSON.parse(raw);
    } catch (e) {
      console.error('Error parsing subjects from localStorage', e);
      return [];
    }
  },

  /**
   * Save subjects array
   */
  saveSubjects(subjects) {
    localStorage.setItem(this.KEYS.SUBJECTS, JSON.stringify(subjects));
  },

  /**
   * Get single subject by ID
   */
  getSubjectById(id) {
    const subjects = this.getSubjects();
    return subjects.find(s => s.id === id) || null;
  },

  /**
   * Add or update a subject
   */
  saveSubject(subject) {
    const subjects = this.getSubjects();
    const index = subjects.findIndex(s => s.id === subject.id);
    if (index >= 0) {
      subjects[index] = { ...subjects[index], ...subject };
    } else {
      subjects.push({
        ...subject,
        id: subject.id || 'sub_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
        createdAt: new Date().toISOString()
      });
    }
    this.saveSubjects(subjects);
    return subjects;
  },

  /**
   * Delete a subject and its associated timetable slots
   */
  deleteSubject(id) {
    let subjects = this.getSubjects();
    subjects = subjects.filter(s => s.id !== id);
    this.saveSubjects(subjects);

    // Remove from timetable
    let timetable = this.getTimetable();
    timetable = timetable.filter(slot => slot.subjectId !== id);
    this.saveTimetable(timetable);
  },

  /**
   * Get weekly timetable slots
   */
  getTimetable() {
    const raw = localStorage.getItem(this.KEYS.TIMETABLE);
    if (!raw) return [];
    try {
      return JSON.parse(raw);
    } catch (e) {
      console.error('Error parsing timetable from localStorage', e);
      return [];
    }
  },

  /**
   * Save timetable
   */
  saveTimetable(slots) {
    localStorage.setItem(this.KEYS.TIMETABLE, JSON.stringify(slots));
  },

  /**
   * Add or update timetable slot
   */
  saveTimetableSlot(slot) {
    const slots = this.getTimetable();
    const index = slots.findIndex(s => s.id === slot.id);
    if (index >= 0) {
      slots[index] = { ...slots[index], ...slot };
    } else {
      slots.push({
        ...slot,
        id: slot.id || 'slot_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4)
      });
    }
    this.saveTimetable(slots);
    return slots;
  },

  /**
   * Delete timetable slot
   */
  deleteTimetableSlot(slotId) {
    let slots = this.getTimetable();
    slots = slots.filter(s => s.id !== slotId);
    this.saveTimetable(slots);
  },

  /**
   * Get Activity Logs
   */
  getLogs() {
    const raw = localStorage.getItem(this.KEYS.LOGS);
    if (!raw) return [];
    try {
      return JSON.parse(raw);
    } catch (e) {
      console.error('Error parsing logs from localStorage', e);
      return [];
    }
  },

  /**
   * Save logs array
   */
  saveLogs(logs) {
    localStorage.setItem(this.KEYS.LOGS, JSON.stringify(logs));
  },

  /**
   * Add a new log entry
   */
  addLog(entry) {
    const logs = this.getLogs();
    const newEntry = {
      ...entry,
      id: 'log_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      timestamp: new Date().toISOString()
    };
    logs.unshift(newEntry); // Newest first
    // Limit to latest 300 logs
    if (logs.length > 300) logs.pop();
    this.saveLogs(logs);
    return newEntry;
  },

  /**
   * Delete a log entry and rollback subject counts
   */
  deleteLog(logId) {
    const logs = this.getLogs();
    const logIndex = logs.findIndex(l => l.id === logId);
    if (logIndex === -1) return false;

    const log = logs[logIndex];
    if (log.subjectId) {
      const subject = this.getSubjectById(log.subjectId);
      if (subject) {
        // Rollback attendance adjustments
        const newAttended = Math.max(0, (subject.attended || 0) - (log.deltaAttended || 0));
        const newTotal = Math.max(0, (subject.total || 0) - (log.deltaTotal || 0));
        this.saveSubject({
          ...subject,
          attended: newAttended,
          total: newTotal
        });
      }
    }

    logs.splice(logIndex, 1);
    this.saveLogs(logs);
    return true;
  },

  /**
   * Get Settings
   */
  getSettings() {
    const raw = localStorage.getItem(this.KEYS.SETTINGS);
    if (!raw) return this.getDefaultSettings();
    try {
      return { ...this.getDefaultSettings(), ...JSON.parse(raw) };
    } catch (e) {
      return this.getDefaultSettings();
    }
  },

  /**
   * Save Settings
   */
  saveSettings(settings) {
    localStorage.setItem(this.KEYS.SETTINGS, JSON.stringify(settings));
  },

  /**
   * Load IIT BHU Sample Preset Data
   */
  loadIITBHUSampleData() {
    const sampleSubjects = [
      {
        id: 'sub_cso101',
        code: 'CSO101',
        name: 'Computer Programming',
        type: 'Lecture',
        room: 'LT-1 (AB-1)',
        credits: 4,
        attended: 24,
        total: 28,
        target: 75,
        notes: 'Prof. AK - 75% strictly checked before Mid-Sem'
      },
      {
        id: 'sub_ma101',
        code: 'MA101',
        name: 'Engineering Mathematics I',
        type: 'Lecture',
        room: 'LT-2',
        credits: 4,
        attended: 18,
        total: 26,
        target: 75,
        notes: 'Calculus and Linear Algebra'
      },
      {
        id: 'sub_phy101',
        code: 'PHY101',
        name: 'Classical & Quantum Physics',
        type: 'Lecture',
        room: 'LT-3',
        credits: 4,
        attended: 22,
        total: 25,
        target: 80,
        notes: 'Strict 80% target requested by department'
      },
      {
        id: 'sub_cy101',
        code: 'CY101',
        name: 'Engineering Chemistry',
        type: 'Lecture',
        room: 'LT-1',
        credits: 3,
        attended: 14,
        total: 20,
        target: 75,
        notes: 'Spectroscopy and polymers'
      },
      {
        id: 'sub_csolab',
        code: 'CSO101L',
        name: 'Computing Laboratory',
        type: 'Lab',
        room: 'CC-Lab 2',
        credits: 2,
        attended: 9,
        total: 10,
        target: 75,
        notes: 'Lab evaluations every alternate week'
      },
      {
        id: 'sub_h101',
        code: 'H101',
        name: 'Professional Communication',
        type: 'Tutorial',
        room: 'AB-2 Room 104',
        credits: 2,
        attended: 11,
        total: 12,
        target: 75,
        notes: 'Presentation and Group Discussions'
      }
    ];

    const sampleTimetable = [
      // Monday
      { id: 'tt_mon_1', day: 'monday', subjectId: 'sub_cso101', startTime: '08:00', endTime: '08:55', room: 'LT-1', type: 'Lecture' },
      { id: 'tt_mon_2', day: 'monday', subjectId: 'sub_ma101', startTime: '09:00', endTime: '09:55', room: 'LT-2', type: 'Lecture' },
      { id: 'tt_mon_3', day: 'monday', subjectId: 'sub_phy101', startTime: '11:00', endTime: '11:55', room: 'LT-3', type: 'Lecture' },
      { id: 'tt_mon_4', day: 'monday', subjectId: 'sub_csolab', startTime: '14:00', endTime: '17:00', room: 'CC-Lab 2', type: 'Lab' },

      // Tuesday
      { id: 'tt_tue_1', day: 'tuesday', subjectId: 'sub_cy101', startTime: '08:00', endTime: '08:55', room: 'LT-1', type: 'Lecture' },
      { id: 'tt_tue_2', day: 'tuesday', subjectId: 'sub_cso101', startTime: '10:00', endTime: '10:55', room: 'LT-1', type: 'Lecture' },
      { id: 'tt_tue_3', day: 'tuesday', subjectId: 'sub_h101', startTime: '12:00', endTime: '12:55', room: 'AB-2 R104', type: 'Tutorial' },

      // Wednesday
      { id: 'tt_wed_1', day: 'wednesday', subjectId: 'sub_ma101', startTime: '08:00', endTime: '08:55', room: 'LT-2', type: 'Lecture' },
      { id: 'tt_wed_2', day: 'wednesday', subjectId: 'sub_phy101', startTime: '09:00', endTime: '09:55', room: 'LT-3', type: 'Lecture' },
      { id: 'tt_wed_3', day: 'wednesday', subjectId: 'sub_cy101', startTime: '11:00', endTime: '11:55', room: 'LT-1', type: 'Lecture' },

      // Thursday
      { id: 'tt_thu_1', day: 'thursday', subjectId: 'sub_cso101', startTime: '09:00', endTime: '09:55', room: 'LT-1', type: 'Lecture' },
      { id: 'tt_thu_2', day: 'thursday', subjectId: 'sub_ma101', startTime: '10:00', endTime: '10:55', room: 'LT-2', type: 'Lecture' },
      { id: 'tt_thu_3', day: 'thursday', subjectId: 'sub_h101', startTime: '14:00', endTime: '14:55', room: 'AB-2 R104', type: 'Tutorial' },

      // Friday
      { id: 'tt_fri_1', day: 'friday', subjectId: 'sub_phy101', startTime: '08:00', endTime: '08:55', room: 'LT-3', type: 'Lecture' },
      { id: 'tt_fri_2', day: 'friday', subjectId: 'sub_cy101', startTime: '10:00', endTime: '10:55', room: 'LT-1', type: 'Lecture' },
      { id: 'tt_fri_3', day: 'friday', subjectId: 'sub_cso101', startTime: '11:00', endTime: '11:55', room: 'LT-1', type: 'Lecture' }
    ];

    const sampleLogs = [
      {
        id: 'log_1',
        date: new Date().toLocaleDateString('en-CA'),
        time: '08:55 AM',
        subjectId: 'sub_cso101',
        subjectCode: 'CSO101',
        action: 'present',
        deltaAttended: 1,
        deltaTotal: 1,
        notes: 'Pointers & Memory Allocation'
      },
      {
        id: 'log_2',
        date: new Date().toLocaleDateString('en-CA'),
        time: '09:55 AM',
        subjectId: 'sub_ma101',
        subjectCode: 'MA101',
        action: 'od',
        deltaAttended: 1,
        deltaTotal: 1,
        notes: 'Technex Fest Organizing OD granted'
      }
    ];

    this.saveSubjects(sampleSubjects);
    this.saveTimetable(sampleTimetable);
    this.saveLogs(sampleLogs);

    return { sampleSubjects, sampleTimetable, sampleLogs };
  },

  /**
   * Export all database contents as JSON string
   */
  exportData() {
    return JSON.stringify({
      version: '1.0',
      timestamp: new Date().toISOString(),
      college: 'IIT (BHU) Varanasi',
      subjects: this.getSubjects(),
      timetable: this.getTimetable(),
      logs: this.getLogs(),
      settings: this.getSettings()
    }, null, 2);
  },

  /**
   * Import data from parsed JSON
   */
  importData(data) {
    if (!data || typeof data !== 'object') throw new Error('Invalid JSON data format');
    if (data.subjects) this.saveSubjects(data.subjects);
    if (data.timetable) this.saveTimetable(data.timetable);
    if (data.logs) this.saveLogs(data.logs);
    if (data.settings) this.saveSettings(data.settings);
    return true;
  },

  /**
   * Clear all stored data
   */
  clearAll() {
    localStorage.removeItem(this.KEYS.SUBJECTS);
    localStorage.removeItem(this.KEYS.TIMETABLE);
    localStorage.removeItem(this.KEYS.LOGS);
    localStorage.removeItem(this.KEYS.SETTINGS);
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = StorageManager;
}
