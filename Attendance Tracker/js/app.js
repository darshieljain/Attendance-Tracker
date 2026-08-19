/**
 * ==========================================================================
 * IIT BHU Attendance Tracker - Master Application Controller (app.js)
 * ==========================================================================
 */

const App = {
  activeTab: 'dashboard',
  selectedDay: TimetableEngine.getCurrentDay(),
  selectedSimSubjectId: null,

  // Calendar State
  calendarYear: new Date().getFullYear(),
  calendarMonth: new Date().getMonth(), // 0-indexed (0=Jan, 11=Dec)
  selectedCalendarCourseId: 'all',
  selectedCalendarDate: null,

  /**
   * Initialize Application
   */
  init() {
    // Only load sample data if subjects storage is completely non-existent or empty
    const subjects = StorageManager.getSubjects();
    if (!subjects || subjects.length === 0) {
      StorageManager.loadIITBHUSampleData();
    }

    this.bindEvents();
    this.renderAll();
    this.setupDateDisplay();
  },

  /**
   * Setup live dates in UI
   */
  setupDateDisplay() {
    const heroDateEl = document.getElementById('heroDateDisplay');
    if (heroDateEl) {
      heroDateEl.textContent = TimetableEngine.getFormattedToday();
    }
  },

  /**
   * Bind DOM Events
   */
  bindEvents() {
    // Nav Tab Buttons (Desktop + Mobile)
    document.querySelectorAll('[data-tab]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const tab = btn.getAttribute('data-tab');
        this.switchTab(tab);
      });
    });

    // Day Selector in Timetable View
    document.querySelectorAll('.day-pill').forEach(pill => {
      pill.addEventListener('click', (e) => {
        document.querySelectorAll('.day-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        this.selectedDay = pill.getAttribute('data-day');
        this.renderTimetableList();
      });
    });

    // Subject Search & Filter
    const searchInput = document.getElementById('subjectSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', () => this.renderSubjectGrid());
    }

    const filterSelect = document.getElementById('subjectFilterSelect');
    if (filterSelect) {
      filterSelect.addEventListener('change', () => this.renderSubjectGrid());
    }

    // Modal Close Buttons
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const modal = btn.closest('.modal-backdrop');
        if (modal) modal.classList.remove('active');
      });
    });

    // Close modal on click outside
    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.remove('active');
      });
    });

    // Form Submissions
    const courseForm = document.getElementById('courseForm');
    if (courseForm) {
      courseForm.addEventListener('submit', (e) => this.handleCourseFormSubmit(e));
    }

    const slotForm = document.getElementById('slotForm');
    if (slotForm) {
      slotForm.addEventListener('submit', (e) => this.handleSlotFormSubmit(e));
    }

    const settingsForm = document.getElementById('settingsForm');
    if (settingsForm) {
      settingsForm.addEventListener('submit', (e) => this.handleSettingsFormSubmit(e));
    }

    // Simulator Sliders
    const simSubjectSelect = document.getElementById('simSubjectSelect');
    if (simSubjectSelect) {
      simSubjectSelect.addEventListener('change', (e) => {
        this.selectedSimSubjectId = e.target.value;
        this.updateSimulator();
      });
    }

    const simAttendSlider = document.getElementById('simAttendSlider');
    if (simAttendSlider) {
      simAttendSlider.addEventListener('input', (e) => {
        document.getElementById('simAttendVal').textContent = e.target.value;
        this.updateSimulator();
      });
    }

    const simBunkSlider = document.getElementById('simBunkSlider');
    if (simBunkSlider) {
      simBunkSlider.addEventListener('input', (e) => {
        document.getElementById('simBunkVal').textContent = e.target.value;
        this.updateSimulator();
      });
    }

    // Forecaster Inputs
    const fcWeeksInput = document.getElementById('fcWeeksInput');
    const fcPerWeekInput = document.getElementById('fcPerWeekInput');
    if (fcWeeksInput && fcPerWeekInput) {
      fcWeeksInput.addEventListener('input', () => this.updateForecaster());
      fcPerWeekInput.addEventListener('input', () => this.updateForecaster());
    }
  },

  /**
   * Switch Active View Tab
   */
  switchTab(tabName) {
    this.activeTab = tabName;

    // Update Nav tabs desktop
    document.querySelectorAll('.nav-tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
    });

    // Update Mobile Nav
    document.querySelectorAll('.mobile-nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
    });

    // Update Panes
    document.querySelectorAll('.tab-pane').forEach(pane => {
      pane.classList.toggle('active', pane.id === `${tabName}Pane`);
    });

    this.playAudio('click');

    // Tab specific renders
    if (tabName === 'simulator') {
      this.populateSimulatorSelect();
      this.updateSimulator();
      this.updateForecaster();
    } else if (tabName === 'timetable') {
      this.renderTimetableList();
    } else if (tabName === 'calendar') {
      this.renderCalendar();
    } else if (tabName === 'logs') {
      this.renderLogsTable();
    } else if (tabName === 'analytics') {
      this.renderAnalytics();
    } else {
      this.renderHeroStats();
      this.renderTodaySchedule();
      this.renderSubjectGrid();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  /**
   * Master Render Function
   */
  renderAll() {
    this.renderHeroStats();
    this.renderTodaySchedule();
    this.renderSubjectGrid();
    this.renderTimetableList();
    this.renderCalendar();
    this.renderLogsTable();
    this.renderAnalytics();
  },

  /**
   * Render Hero Aggregate Statistics
   */
  renderHeroStats() {
    const subjects = StorageManager.getSubjects();
    const agg = AttendanceCalculator.calculateAggregate(subjects);

    // Update Hero Numbers
    const heroAttendedEl = document.getElementById('heroAttendedVal');
    const heroConductedEl = document.getElementById('heroConductedVal');
    const heroSafeBunksEl = document.getElementById('heroSafeBunksVal');
    const heroSafeSubsEl = document.getElementById('heroSafeSubsVal');
    const heroDangerSubsEl = document.getElementById('heroDangerSubsVal');

    if (heroAttendedEl) heroAttendedEl.textContent = agg.totalAttended;
    if (heroConductedEl) heroConductedEl.textContent = agg.totalConducted;
    if (heroSafeBunksEl) heroSafeBunksEl.textContent = agg.totalSafeBunks;
    if (heroSafeSubsEl) heroSafeSubsEl.textContent = agg.safeCount;
    if (heroDangerSubsEl) heroDangerSubsEl.textContent = agg.dangerCount;

    // Overall Ring
    const ringProgress = document.getElementById('heroOverallRingProgress');
    const ringPct = document.getElementById('heroOverallRingPct');
    const standingPill = document.getElementById('heroStandingPill');

    const radius = 54;
    const circumference = 2 * Math.PI * radius;

    if (ringProgress) {
      ringProgress.style.strokeDasharray = `${circumference} ${circumference}`;
      const offset = circumference - (agg.overallPercentage / 100) * circumference;
      ringProgress.style.strokeDashoffset = isNaN(offset) ? circumference : offset;

      if (agg.overallPercentage >= 80) {
        ringProgress.style.stroke = 'var(--color-safe)';
      } else if (agg.overallPercentage >= 75) {
        ringProgress.style.stroke = 'var(--color-warning)';
      } else {
        ringProgress.style.stroke = 'var(--color-danger)';
      }
    }

    if (ringPct) {
      ringPct.textContent = `${agg.overallPercentage}%`;
      if (agg.overallPercentage >= 80) ringPct.style.color = 'var(--color-safe)';
      else if (agg.overallPercentage >= 75) ringPct.style.color = 'var(--color-warning)';
      else ringPct.style.color = 'var(--color-danger)';
    }

    if (standingPill) {
      const defaultTarget = StorageManager.getSettings().defaultTarget || 75;
      if (agg.totalConducted === 0) {
        standingPill.textContent = 'No data recorded';
        standingPill.className = 'overall-standing-pill';
        standingPill.style.background = 'var(--bg-surface-active)';
        standingPill.style.color = 'var(--text-muted)';
      } else if (agg.overallPercentage >= defaultTarget) {
        standingPill.textContent = `Target Met (≥${defaultTarget}%)`;
        standingPill.className = 'overall-standing-pill';
        standingPill.style.background = 'var(--color-safe-bg)';
        standingPill.style.color = 'var(--color-safe)';
        standingPill.style.border = '1px solid var(--color-safe-border)';
      } else {
        standingPill.textContent = `Below Target (<${defaultTarget}%)`;
        standingPill.className = 'overall-standing-pill';
        standingPill.style.background = 'var(--color-danger-bg)';
        standingPill.style.color = 'var(--color-danger)';
        standingPill.style.border = '1px solid var(--color-danger-border)';
      }
    }
  },

  /**
   * Render Today's Scheduled Classes
   */
  renderTodaySchedule() {
    const container = document.getElementById('todayScheduleList');
    if (!container) return;

    const currentDay = TimetableEngine.getCurrentDay();
    const slots = TimetableEngine.getSlotsForDay(currentDay);

    if (slots.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="padding: 2rem 1rem;">
          <div class="empty-state-icon">
            <svg viewBox="0 0 24 24"><path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
          </div>
          <div class="empty-state-title" style="font-size: 1rem;">No classes scheduled for today (${TimetableEngine.DAY_NAMES[currentDay]})</div>
          <div class="empty-state-text" style="font-size: 0.8rem;">
            Enjoy your free day or configure your weekly timetable slots in the <strong>Timetable</strong> tab.
          </div>
          <button class="btn btn-secondary btn-sm" onclick="App.switchTab('timetable')">
            Configure Timetable
          </button>
        </div>
      `;
      return;
    }

    container.innerHTML = slots.map(slot => {
      const subject = StorageManager.getSubjectById(slot.subjectId);
      if (!subject) return '';

      const todayLog = TimetableEngine.getTodayLogForSlot(slot.id, subject.id);
      const isMarked = !!todayLog;

      let markedStateHTML = '';
      let cardBorderClass = '';

      if (isMarked) {
        cardBorderClass = `marked-${todayLog.action}`;
        const actionLabels = {
          present: 'Marked Present',
          absent: 'Marked Absent',
          od: 'On-Duty (OD)',
          cancelled: 'Cancelled'
        };
        markedStateHTML = `
          <div class="slot-marked-state">
            <span class="marked-pill ${todayLog.action}">
              ${actionLabels[todayLog.action] || todayLog.action}
            </span>
            <button class="btn btn-ghost btn-sm" onclick="App.undoLog('${todayLog.id}')" title="Undo this attendance mark">
              Undo
            </button>
          </div>
        `;
      } else {
        markedStateHTML = `
          <div class="slot-actions">
            <button class="slot-btn slot-btn-present" onclick="App.markSlot('${subject.id}', '${slot.id}', 'present')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
              Present
            </button>
            <button class="slot-btn slot-btn-absent" onclick="App.markSlot('${subject.id}', '${slot.id}', 'absent')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="6"/></svg>
              Absent
            </button>
            <button class="slot-btn slot-btn-od" onclick="App.promptODMark('${subject.id}', '${slot.id}')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
              OD
            </button>
            <button class="slot-btn slot-btn-cancel" onclick="App.markSlot('${subject.id}', '${slot.id}', 'cancelled')">
              Cancel
            </button>
          </div>
        `;
      }

      return `
        <div class="today-slot-card ${cardBorderClass}">
          <div class="slot-left">
            <div class="slot-time-badge">
              <span class="time-start">${slot.startTime || '08:00'}</span>
              <span>${slot.endTime || '08:55'}</span>
            </div>
            <div class="slot-info">
              <div class="slot-header">
                <span class="slot-code">${subject.code}</span>
                <span class="slot-type-badge">${slot.type || subject.type || 'Lecture'}</span>
                <span class="slot-room-badge">${slot.room || subject.room || 'LT'}</span>
              </div>
              <div class="slot-title">${subject.name}</div>
            </div>
          </div>
          ${markedStateHTML}
        </div>
      `;
    }).join('');
  },

  /**
   * Render Subject Cards / Bunkometer Grid
   */
  renderSubjectGrid() {
    const grid = document.getElementById('subjectsGrid');
    if (!grid) return;

    let subjects = StorageManager.getSubjects();
    const countBadge = document.getElementById('subjectTotalCount');
    if (countBadge) countBadge.textContent = subjects.length;

    // Filter and search
    const searchVal = (document.getElementById('subjectSearchInput')?.value || '').toLowerCase();
    const filterVal = document.getElementById('subjectFilterSelect')?.value || 'all';

    if (searchVal) {
      subjects = subjects.filter(s => 
        (s.code && s.code.toLowerCase().includes(searchVal)) || 
        (s.name && s.name.toLowerCase().includes(searchVal))
      );
    }

    if (filterVal !== 'all') {
      subjects = subjects.filter(s => {
        const metric = AttendanceCalculator.getBunkStatus(s.attended || 0, s.total || 0, s.target || 75);
        return metric.status === filterVal;
      });
    }

    if (subjects.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div class="empty-state-icon">
            <svg viewBox="0 0 24 24"><path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/></svg>
          </div>
          <div class="empty-state-title">No Courses Found</div>
          <div class="empty-state-text">No courses match your current search or filter criteria. Add a new course to start tracking!</div>
          <button class="btn btn-primary btn-sm" onclick="App.openCourseModal()">
            <svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Add Course
          </button>
        </div>
      `;
      return;
    }

    const radius = 32;
    const circumference = 2 * Math.PI * radius;

    grid.innerHTML = subjects.map(s => {
      const a = Number(s.attended) || 0;
      const t = Number(s.total) || 0;
      const target = Number(s.target) || 75;
      const metric = AttendanceCalculator.getBunkStatus(a, t, target);

      const offset = circumference - (metric.percentage / 100) * circumference;
      const strokeDashoffset = isNaN(offset) ? circumference : offset;

      return `
        <div class="subject-card" data-id="${s.id}">
          <div class="subject-card-top">
            <div class="subject-header-info">
              <div class="subject-code-row">
                <span class="subject-code">${s.code}</span>
                <span class="subject-badge">${s.type || 'Lecture'}</span>
                ${s.credits !== undefined ? `<span class="subject-badge">${s.credits} Credits</span>` : ''}
              </div>
              <div class="subject-name">${s.name}</div>
            </div>
            <button class="subject-menu-btn" onclick="App.openCourseMenu('${s.id}')" title="Options">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>
            </button>
          </div>

          <div class="subject-card-stats">
            <div class="subject-ring-wrap">
              <svg class="subject-ring-svg" viewBox="0 0 76 76">
                <circle class="subject-ring-bg" cx="38" cy="38" r="${radius}"></circle>
                <circle class="subject-ring-progress" cx="38" cy="38" r="${radius}"
                  style="stroke-dasharray: ${circumference} ${circumference}; stroke-dashoffset: ${strokeDashoffset}; stroke: ${metric.color};">
                </circle>
              </svg>
              <div class="subject-ring-center">
                <span class="subject-ring-pct" style="color: ${metric.color};">${metric.percentage}%</span>
              </div>
            </div>

            <div class="subject-stats-details">
              <div class="subject-count-line">
                Attended: <strong>${a}</strong> / <strong>${t}</strong>
              </div>
              <div class="bunkometer-pill ${metric.badgeClass}">
                ${metric.status === 'safe' ? `
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                ` : metric.status === 'warning' ? `
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                ` : `
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                `}
                <span>${metric.message}</span>
              </div>
            </div>
          </div>

          <!-- Quick Increment / Decrement Counters -->
          <div class="subject-card-counters">
            <div class="counter-box">
              <div class="counter-meta">
                <span class="counter-label">Attended</span>
                <span class="counter-val">${a}</span>
              </div>
              <div class="counter-actions">
                <button class="counter-btn" onclick="App.adjustSubjectAttendance('${s.id}', -1, -1)" ${a <= 0 ? 'disabled' : ''} title="Decrease attended">-</button>
                <button class="counter-btn" onclick="App.adjustSubjectAttendance('${s.id}', 1, 1)" title="Increase attended (Present)">+</button>
              </div>
            </div>

            <div class="counter-box">
              <div class="counter-meta">
                <span class="counter-label">Missed</span>
                <span class="counter-val">${Math.max(0, t - a)}</span>
              </div>
              <div class="counter-actions">
                <button class="counter-btn" onclick="App.adjustSubjectAttendance('${s.id}', 0, -1)" ${t <= a ? 'disabled' : ''} title="Decrease missed">-</button>
                <button class="counter-btn" onclick="App.adjustSubjectAttendance('${s.id}', 0, 1)" title="Increase missed (Absent)">+</button>
              </div>
            </div>
          </div>

          <div class="subject-card-footer">
            <span class="subject-target-tag">Target: <strong>${target}%</strong></span>
            <div style="display: flex; align-items: center; gap: 0.35rem;">
              <button class="btn btn-ghost btn-sm" onclick="App.viewCourseInCalendar('${s.id}')" title="View monthly attendance calendar for ${s.code}">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                Calendar
              </button>
              <button class="btn btn-ghost btn-sm" onclick="App.launchSimulatorForSubject('${s.id}')" title="Run What-If Bunk Simulation">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
                Simulate
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  },

  /**
   * Adjust Subject Attendance manually via +/-
   */
  adjustSubjectAttendance(subjectId, deltaAttended, deltaTotal) {
    const subject = StorageManager.getSubjectById(subjectId);
    if (!subject) return;

    const newAttended = Math.max(0, (subject.attended || 0) + deltaAttended);
    const newTotal = Math.max(0, (subject.total || 0) + deltaTotal);

    if (newAttended > newTotal) return;

    StorageManager.saveSubject({
      ...subject,
      attended: newAttended,
      total: newTotal
    });

    // Create log entry for manual adjustment
    const now = new Date();
    StorageManager.addLog({
      date: now.toLocaleDateString('en-CA'),
      time: now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      subjectId: subject.id,
      subjectCode: subject.code,
      action: deltaAttended > 0 ? 'present' : (deltaTotal > 0 ? 'absent' : 'manual'),
      deltaAttended,
      deltaTotal,
      notes: 'Quick manual adjustment'
    });

    this.playAudio('click');
    this.renderHeroStats();
    this.renderSubjectGrid();
    this.renderCalendar();
  },

  /**
   * Mark Timetable Slot Attendance
   */
  markSlot(subjectId, slotId, action, notes = '') {
    const result = TimetableEngine.markAttendance(subjectId, slotId, action, notes);
    if (result.success) {
      const msgs = {
        present: 'Marked Present (+1 Attended)',
        absent: 'Marked Absent (+1 Missed)',
        od: 'Marked On-Duty (OD Leave)',
        cancelled: 'Marked Cancelled'
      };
      this.showToast(msgs[action] || 'Attendance updated', action === 'present' ? 'safe' : (action === 'absent' ? 'danger' : 'info'));
      this.playAudio(action === 'present' ? 'success' : 'click');
      this.renderHeroStats();
      this.renderTodaySchedule();
      this.renderSubjectGrid();
      this.renderCalendar();
    } else {
      this.showToast(result.error || 'Failed to update', 'danger');
    }
  },

  /**
   * Prompt OD dialog
   */
  promptODMark(subjectId, slotId) {
    const subject = StorageManager.getSubjectById(subjectId);
    const reason = prompt(`Enter On-Duty / Exemption Reason for ${subject?.code || 'course'} (e.g., Technex, Kashiyatra, Medical, Sports):`, 'IIT BHU Fest / Club OD');
    if (reason !== null) {
      this.markSlot(subjectId, slotId, 'od', reason);
    }
  },

  /**
   * Undo a log entry
   */
  undoLog(logId) {
    const success = StorageManager.deleteLog(logId);
    if (success) {
      this.showToast('Attendance mark undone', 'info');
      this.playAudio('click');
      this.renderAll();
    }
  },

  // ==========================================================================
  // ATTENDANCE CALENDAR ENGINE
  // ==========================================================================

  MONTH_NAMES: [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ],

  /**
   * Render Attendance Calendar
   */
  renderCalendar() {
    const grid = document.getElementById('calendarDaysGrid');
    const titleEl = document.getElementById('calendarMonthTitle');
    const filterSelect = document.getElementById('calendarCourseFilter');
    if (!grid || !titleEl) return;

    // Set Month/Year Title
    titleEl.textContent = `${this.MONTH_NAMES[this.calendarMonth]} ${this.calendarYear}`;

    // Populate Course Filter
    const subjects = StorageManager.getSubjects();
    if (filterSelect) {
      filterSelect.innerHTML = `
        <option value="all" ${this.selectedCalendarCourseId === 'all' ? 'selected' : ''}>All Courses</option>
        ${subjects.map(s => `
          <option value="${s.id}" ${s.id === this.selectedCalendarCourseId ? 'selected' : ''}>
            ${s.code} - ${s.name}
          </option>
        `).join('')}
      `;
    }

    // Get all logs
    const allLogs = StorageManager.getLogs();
    const monthIndex = this.calendarMonth; // 0-11
    const year = this.calendarYear;

    // Filter logs for this month & selected course
    const monthLogs = allLogs.filter(log => {
      if (!log.date) return false;
      const [logYear, logMonth] = log.date.split('-').map(Number);
      if (logYear !== year || logMonth !== (monthIndex + 1)) return false;
      if (this.selectedCalendarCourseId !== 'all' && log.subjectId !== this.selectedCalendarCourseId) return false;
      return true;
    });

    // Compute month summary statistics
    let mAttended = 0;
    let mMissed = 0;
    let mOd = 0;
    let mCancelled = 0;

    monthLogs.forEach(l => {
      if (l.action === 'present') mAttended++;
      else if (l.action === 'absent') mMissed++;
      else if (l.action === 'od') mOd++;
      else if (l.action === 'cancelled') mCancelled++;
    });

    const mTotal = mAttended + mMissed + mOd + mCancelled;
    const settings = StorageManager.getSettings();
    const effectiveAttended = mAttended + (settings.odPolicy === 'attended' ? mOd : 0);
    const effectiveTotal = mAttended + mMissed + (settings.odPolicy === 'attended' ? mOd : 0);
    const mPct = AttendanceCalculator.calculatePercentage(effectiveAttended, effectiveTotal);

    const elTotal = document.getElementById('calStatTotal');
    const elAtt = document.getElementById('calStatAttended');
    const elMiss = document.getElementById('calStatMissed');
    const elOd = document.getElementById('calStatOd');
    const elPct = document.getElementById('calStatPct');

    if (elTotal) elTotal.textContent = mTotal;
    if (elAtt) elAtt.textContent = mAttended;
    if (elMiss) elMiss.textContent = mMissed;
    if (elOd) elOd.textContent = mOd;
    if (elPct) {
      elPct.textContent = `${mPct}%`;
      elPct.style.color = mPct >= 80 ? 'var(--color-safe)' : (mPct >= 75 ? 'var(--color-warning)' : 'var(--color-danger)');
    }

    // Group logs by YYYY-MM-DD
    const logsByDate = {};
    monthLogs.forEach(l => {
      if (!logsByDate[l.date]) logsByDate[l.date] = [];
      logsByDate[l.date].push(l);
    });

    // Calendar Grid Mathematics
    const firstDayIndex = new Date(year, monthIndex, 1).getDay(); // 0 = Sun, 6 = Sat
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, monthIndex, 0).getDate();
    const todayDateStr = new Date().toLocaleDateString('en-CA');

    let html = '';

    // 1. Previous Month Leading Days
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const prevDateNum = daysInPrevMonth - i;
      html += `
        <div class="calendar-day-cell other-month">
          <div class="calendar-day-top">
            <span class="calendar-day-number">${prevDateNum}</span>
          </div>
        </div>
      `;
    }

    // 2. Current Month Days
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const isToday = (dateStr === todayDateStr);
      const dayLogs = logsByDate[dateStr] || [];

      let eventsHTML = '';
      if (dayLogs.length > 0) {
        const visibleLogs = dayLogs.slice(0, 3);
        eventsHTML = `
          <div class="calendar-events-wrap">
            ${visibleLogs.map(l => `
              <div class="cal-chip ${l.action}" title="${l.subjectCode || 'Class'}: ${l.action.toUpperCase()} (${l.time || ''})">
                <span class="cal-chip-code">${l.subjectCode || 'Class'}</span>
                <span>${l.action === 'present' ? '✓' : (l.action === 'absent' ? '✗' : (l.action === 'od' ? '★' : '⊘'))}</span>
              </div>
            `).join('')}
            ${dayLogs.length > 3 ? `<span class="cal-more-badge">+${dayLogs.length - 3} more</span>` : ''}
          </div>
        `;
      }

      html += `
        <div class="calendar-day-cell ${isToday ? 'today' : ''} ${dayLogs.length > 0 ? 'has-events' : ''}" 
             onclick="App.openDayDetailsModal('${dateStr}')" title="Click to inspect/log attendance for ${dateStr}">
          <div class="calendar-day-top">
            <span class="calendar-day-number">${d}</span>
            ${isToday ? '<span style="font-size: 0.6rem; color: #818cf8; font-weight: 800;">TODAY</span>' : ''}
          </div>
          ${eventsHTML}
        </div>
      `;
    }

    // 3. Next Month Trailing Days to complete 7-day row
    const totalCellsSoFar = firstDayIndex + daysInMonth;
    const remainingCells = (totalCellsSoFar % 7 === 0) ? 0 : (7 - (totalCellsSoFar % 7));
    for (let nextDay = 1; nextDay <= remainingCells; nextDay++) {
      html += `
        <div class="calendar-day-cell other-month">
          <div class="calendar-day-top">
            <span class="calendar-day-number">${nextDay}</span>
          </div>
        </div>
      `;
    }

    grid.innerHTML = html;
  },

  /**
   * Calendar Navigation
   */
  prevMonth() {
    this.calendarMonth--;
    if (this.calendarMonth < 0) {
      this.calendarMonth = 11;
      this.calendarYear--;
    }
    this.renderCalendar();
  },

  nextMonth() {
    this.calendarMonth++;
    if (this.calendarMonth > 11) {
      this.calendarMonth = 0;
      this.calendarYear++;
    }
    this.renderCalendar();
  },

  goToToday() {
    this.calendarYear = new Date().getFullYear();
    this.calendarMonth = new Date().getMonth();
    this.renderCalendar();
  },

  handleCalendarFilterChange(courseId) {
    this.selectedCalendarCourseId = courseId;
    this.renderCalendar();
  },

  /**
   * Quick jump to Calendar filtered for a specific subject
   */
  viewCourseInCalendar(subjectId) {
    this.selectedCalendarCourseId = subjectId;
    this.switchTab('calendar');
  },

  /**
   * Open Day Inspector & Backdate Modal
   */
  openDayDetailsModal(dateStr) {
    this.selectedCalendarDate = dateStr;
    const modal = document.getElementById('dayDetailsModal');
    const titleEl = document.getElementById('dayModalTitle');
    const listEl = document.getElementById('dayModalLogsList');
    const subSelect = document.getElementById('dayMarkSubject');
    if (!modal || !titleEl || !listEl) return;

    // Format Date for Title
    const [y, m, d] = dateStr.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    const formattedDate = dateObj.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
    titleEl.textContent = formattedDate;

    // Populate Course Select
    const subjects = StorageManager.getSubjects();
    if (subSelect) {
      subSelect.innerHTML = subjects.map(s => `
        <option value="${s.id}" ${s.id === this.selectedCalendarCourseId ? 'selected' : ''}>
          ${s.code} - ${s.name}
        </option>
      `).join('');
    }

    // List logs on this date
    const allLogs = StorageManager.getLogs();
    const dayLogs = allLogs.filter(l => l.date === dateStr);

    if (dayLogs.length === 0) {
      listEl.innerHTML = `
        <div style="font-size: var(--text-xs); color: var(--text-muted); padding: 0.5rem 0; font-style: italic;">
          No classes marked yet on this date.
        </div>
      `;
    } else {
      listEl.innerHTML = dayLogs.map(l => `
        <div class="day-log-card">
          <div class="day-log-card-left">
            <span class="log-action-badge ${l.action}">
              ${l.action.toUpperCase()}
            </span>
            <div>
              <div style="font-family: var(--font-mono); font-weight: 700; color: var(--text-primary); font-size: 0.85rem;">
                ${l.subjectCode || 'Course'}
              </div>
              <div style="font-size: 0.75rem; color: var(--text-muted);">
                ${l.time || 'Logged'} ${l.notes ? `• ${l.notes}` : ''}
              </div>
            </div>
          </div>
          <button class="btn btn-ghost btn-sm" onclick="App.undoCalendarLog('${l.id}', '${dateStr}')" title="Undo this attendance mark">
            Undo
          </button>
        </div>
      `).join('');
    }

    modal.classList.add('active');
  },

  /**
   * Handle Day Mark Form Submission (Backdating / Date Marking)
   */
  handleDayMarkSubmit(e) {
    e.preventDefault();
    const dateStr = this.selectedCalendarDate || new Date().toLocaleDateString('en-CA');
    const subjectId = document.getElementById('dayMarkSubject').value;
    const action = document.getElementById('dayMarkAction').value;
    const notes = document.getElementById('dayMarkNotes').value.trim();

    const subject = StorageManager.getSubjectById(subjectId);
    if (!subject) return;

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
        }
        break;
      case 'cancelled':
        deltaAttended = 0;
        deltaTotal = 0;
        break;
    }

    // Update Subject Counts
    const newAttended = Math.max(0, (subject.attended || 0) + deltaAttended);
    const newTotal = Math.max(0, (subject.total || 0) + deltaTotal);

    StorageManager.saveSubject({
      ...subject,
      attended: newAttended,
      total: newTotal
    });

    // Add Log Entry with date
    StorageManager.addLog({
      date: dateStr,
      time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      subjectId: subject.id,
      subjectCode: subject.code,
      action: action,
      deltaAttended,
      deltaTotal,
      notes: notes || (action === 'od' ? 'On-Duty' : '')
    });

    // Clear note input
    document.getElementById('dayMarkNotes').value = '';

    this.showToast(`Marked ${subject.code} as ${action.toUpperCase()} on ${dateStr}`, 'safe');
    this.playAudio('success');

    // Refresh UI & modal view
    this.openDayDetailsModal(dateStr);
    this.renderHeroStats();
    this.renderSubjectGrid();
    this.renderCalendar();
  },

  /**
   * Undo a log from calendar day modal
   */
  undoCalendarLog(logId, dateStr) {
    const success = StorageManager.deleteLog(logId);
    if (success) {
      this.showToast('Attendance mark undone', 'info');
      this.playAudio('click');
      this.openDayDetailsModal(dateStr);
      this.renderHeroStats();
      this.renderSubjectGrid();
      this.renderCalendar();
    }
  },

  // ==========================================================================
  // SIMULATOR & FORECASTER
  // ==========================================================================

  /**
   * Populate simulator select dropdown
   */
  populateSimulatorSelect() {
    const select = document.getElementById('simSubjectSelect');
    if (!select) return;

    const subjects = StorageManager.getSubjects();
    if (subjects.length === 0) {
      select.innerHTML = '<option value="">No courses available</option>';
      return;
    }

    select.innerHTML = subjects.map(s => `
      <option value="${s.id}" ${s.id === this.selectedSimSubjectId ? 'selected' : ''}>
        ${s.code} - ${s.name}
      </option>
    `).join('');

    if (!this.selectedSimSubjectId && subjects.length > 0) {
      this.selectedSimSubjectId = subjects[0].id;
    }
  },

  /**
   * Launch Simulator directly for a specific subject
   */
  launchSimulatorForSubject(subjectId) {
    this.selectedSimSubjectId = subjectId;
    this.switchTab('simulator');
  },

  /**
   * Update What-If Simulator calculations
   */
  updateSimulator() {
    const subjectId = document.getElementById('simSubjectSelect')?.value || this.selectedSimSubjectId;
    const subject = StorageManager.getSubjectById(subjectId);
    if (!subject) return;

    const willAttend = parseInt(document.getElementById('simAttendSlider')?.value || 0, 10);
    const willBunk = parseInt(document.getElementById('simBunkSlider')?.value || 0, 10);

    const a = Number(subject.attended) || 0;
    const t = Number(subject.total) || 0;
    const target = Number(subject.target) || 75;

    const sim = AttendanceCalculator.simulate(a, t, willAttend, willBunk, target);

    // Current column
    const curPctEl = document.getElementById('simCurPct');
    const curCntEl = document.getElementById('simCurCounts');
    if (curPctEl) curPctEl.textContent = `${sim.currentPct}%`;
    if (curCntEl) curCntEl.textContent = `${sim.currentAttended}/${sim.currentTotal}`;

    // Projected column
    const projPctEl = document.getElementById('simProjPct');
    const projCntEl = document.getElementById('simProjCounts');
    const deltaBadge = document.getElementById('simDeltaBadge');
    const messageBox = document.getElementById('simImpactMessage');

    if (projPctEl) {
      projPctEl.textContent = `${sim.newPct}%`;
      projPctEl.style.color = sim.projectedStatus.color;
    }
    if (projCntEl) projCntEl.textContent = `${sim.newAttended}/${sim.newTotal}`;

    if (deltaBadge) {
      const sign = sim.deltaPct > 0 ? '+' : '';
      deltaBadge.textContent = `${sign}${sim.deltaPct}%`;
      deltaBadge.className = `sim-delta-badge ${sim.deltaPct >= 0 ? 'sim-delta-positive' : 'sim-delta-negative'}`;
    }

    if (messageBox) {
      messageBox.textContent = sim.projectedStatus.message;
      messageBox.className = `bunkometer-pill ${sim.projectedStatus.badgeClass}`;
    }
  },

  /**
   * Update Semester Forecaster
   */
  updateForecaster() {
    const weeksRemaining = parseInt(document.getElementById('fcWeeksInput')?.value || 6, 10);
    const perWeek = parseInt(document.getElementById('fcPerWeekInput')?.value || 4, 10);

    const subjectId = document.getElementById('simSubjectSelect')?.value || this.selectedSimSubjectId;
    const subject = StorageManager.getSubjectById(subjectId);
    if (!subject) return;

    const fc = AttendanceCalculator.forecastSemester(
      Number(subject.attended) || 0,
      Number(subject.total) || 0,
      Number(subject.target) || 75,
      weeksRemaining,
      perWeek
    );

    const fcRemClasses = document.getElementById('fcRemClasses');
    const fcMustAttend = document.getElementById('fcMustAttend');
    const fcMaxBunks = document.getElementById('fcMaxBunks');

    if (fcRemClasses) fcRemClasses.textContent = fc.remainingClasses;
    if (fcMustAttend) fcMustAttend.textContent = fc.remainingToAttend;
    if (fcMaxBunks) fcMaxBunks.textContent = fc.maxFutureBunksAllowed;
  },

  // ==========================================================================
  // TIMETABLE & LOGS
  // ==========================================================================

  /**
   * Render Timetable Slots in Timetable Tab
   */
  renderTimetableList() {
    const container = document.getElementById('timetableSlotsList');
    if (!container) return;

    const day = this.selectedDay;
    const slots = TimetableEngine.getSlotsForDay(day);

    if (slots.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="padding: 2.5rem 1rem;">
          <div class="empty-state-title" style="font-size: 1rem;">No slots for ${TimetableEngine.DAY_NAMES[day]}</div>
          <div class="empty-state-text" style="font-size: 0.8rem;">Click "+ Add Class Slot" to add a scheduled period for this day.</div>
        </div>
      `;
      return;
    }

    container.innerHTML = slots.map(slot => {
      const subject = StorageManager.getSubjectById(slot.subjectId);
      return `
        <div class="tt-slot-item">
          <div class="tt-slot-left">
            <div class="tt-slot-time">
              ${slot.startTime} - ${slot.endTime}
            </div>
            <div class="slot-info">
              <div class="slot-header">
                <span class="slot-code">${subject ? subject.code : 'Unknown'}</span>
                <span class="slot-type-badge">${slot.type || 'Lecture'}</span>
                <span class="slot-room-badge">${slot.room || 'LT'}</span>
              </div>
              <div class="slot-title">${subject ? subject.name : 'Deleted Subject'}</div>
            </div>
          </div>
          <button class="btn btn-ghost btn-sm" onclick="App.deleteSlot('${slot.id}')" title="Delete slot">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-danger)" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </div>
      `;
    }).join('');
  },

  /**
   * Delete Slot
   */
  deleteSlot(slotId) {
    if (confirm('Are you sure you want to remove this timetable slot?')) {
      StorageManager.deleteTimetableSlot(slotId);
      this.showToast('Slot removed from timetable', 'info');
      this.renderTimetableList();
      this.renderTodaySchedule();
    }
  },

  /**
   * Render Logs Table
   */
  renderLogsTable() {
    const tbody = document.getElementById('logsTableBody');
    if (!tbody) return;

    const logs = StorageManager.getLogs();
    if (logs.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align: center; padding: 2.5rem; color: var(--text-muted);">
            No attendance history recorded yet.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = logs.map(log => `
      <tr>
        <td style="font-family: var(--font-mono); font-size: 0.8rem;">${log.date} ${log.time || ''}</td>
        <td><strong>${log.subjectCode || 'Course'}</strong></td>
        <td>
          <span class="log-action-badge ${log.action}">
            ${log.action.toUpperCase()}
          </span>
        </td>
        <td style="font-family: var(--font-mono); font-size: 0.8rem;">
          ${log.deltaAttended > 0 ? `+${log.deltaAttended}` : '0'} / ${log.deltaTotal > 0 ? `+${log.deltaTotal}` : '0'}
        </td>
        <td style="font-size: 0.8rem; color: var(--text-secondary);">${log.notes || '-'}</td>
        <td style="text-align: right;">
          <button class="btn btn-ghost btn-sm" onclick="App.undoLog('${log.id}')" title="Undo & delete this log entry">
            Undo
          </button>
        </td>
      </tr>
    `).join('');
  },

  /**
   * Render Analytics Tab
   */
  renderAnalytics() {
    const container = document.getElementById('analyticsContent');
    if (!container) return;

    const subjects = StorageManager.getSubjects();
    const agg = AttendanceCalculator.calculateAggregate(subjects);

    container.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 1.5rem;">
        <div style="background: var(--bg-surface-elevated); border: 1px solid var(--border-medium); border-radius: var(--radius-xl); padding: 1.5rem;">
          <h3 style="font-size: 1.15rem; font-weight: 700; margin-bottom: 1rem; color: var(--text-primary);">
            Overall Standing & 75% Rule Compliance
          </h3>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
            <div style="background: var(--bg-surface); padding: 1rem; border-radius: var(--radius-md); border: 1px solid var(--border-subtle);">
              <div style="font-size: 0.75rem; color: var(--text-muted); font-weight: 700; text-transform: uppercase;">Aggregate %</div>
              <div style="font-family: var(--font-mono); font-size: 2rem; font-weight: 800; color: ${agg.overallPercentage >= 75 ? 'var(--color-safe)' : 'var(--color-danger)'};">
                ${agg.overallPercentage}%
              </div>
            </div>
            <div style="background: var(--bg-surface); padding: 1rem; border-radius: var(--radius-md); border: 1px solid var(--border-subtle);">
              <div style="font-size: 0.75rem; color: var(--text-muted); font-weight: 700; text-transform: uppercase;">Courses in Safe Zone (≥80%)</div>
              <div style="font-family: var(--font-mono); font-size: 2rem; font-weight: 800; color: var(--color-safe);">
                ${agg.safeCount} / ${agg.totalSubjects}
              </div>
            </div>
            <div style="background: var(--bg-surface); padding: 1rem; border-radius: var(--radius-md); border: 1px solid var(--border-subtle);">
              <div style="font-size: 0.75rem; color: var(--text-muted); font-weight: 700; text-transform: uppercase;">Courses at Risk (<75%)</div>
              <div style="font-family: var(--font-mono); font-size: 2rem; font-weight: 800; color: var(--color-danger);">
                ${agg.dangerCount}
              </div>
            </div>
            <div style="background: var(--bg-surface); padding: 1rem; border-radius: var(--radius-md); border: 1px solid var(--border-subtle);">
              <div style="font-size: 0.75rem; color: var(--text-muted); font-weight: 700; text-transform: uppercase;">Total Safe Bunks Available</div>
              <div style="font-family: var(--font-mono); font-size: 2rem; font-weight: 800; color: var(--brand-gold);">
                ${agg.totalSafeBunks}
              </div>
            </div>
          </div>
        </div>

        <div style="background: var(--bg-surface-elevated); border: 1px solid var(--border-medium); border-radius: var(--radius-xl); padding: 1.5rem;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
            <h3 style="font-size: 1.15rem; font-weight: 700; color: var(--text-primary);">Course-Wise Breakdown</h3>
            <button class="btn btn-secondary btn-sm" onclick="window.print()">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
              Print / Save PDF Report
            </button>
          </div>
          <div class="log-table-container">
            <table class="log-table">
              <thead>
                <tr>
                  <th>Course Code</th>
                  <th>Course Name</th>
                  <th>Credits</th>
                  <th>Attended / Total</th>
                  <th>Attendance %</th>
                  <th>Status</th>
                  <th>Bunk / Recovery Guide</th>
                </tr>
              </thead>
              <tbody>
                ${subjects.map(s => {
                  const metric = AttendanceCalculator.getBunkStatus(s.attended || 0, s.total || 0, s.target || 75);
                  return `
                    <tr>
                      <td style="font-family: var(--font-mono); font-weight: 700; color: var(--text-primary);">${s.code}</td>
                      <td>${s.name}</td>
                      <td style="font-family: var(--font-mono);">${s.credits !== undefined ? s.credits : '-'}</td>
                      <td style="font-family: var(--font-mono);">${s.attended || 0} / ${s.total || 0}</td>
                      <td style="font-family: var(--font-mono); font-weight: 700; color: ${metric.color};">${metric.percentage}%</td>
                      <td>
                        <span class="log-action-badge ${metric.badgeClass}">${metric.status.toUpperCase()}</span>
                      </td>
                      <td style="font-size: 0.8rem; color: var(--text-secondary);">${metric.message}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  // ==========================================================================
  // MODALS & ACTIONS
  // ==========================================================================

  /**
   * Modal Open Helpers
   */
  openCourseModal(subjectId = null) {
    const modal = document.getElementById('courseModal');
    const title = document.getElementById('courseModalTitle');
    const form = document.getElementById('courseForm');
    if (!modal || !form) return;

    form.reset();

    if (subjectId) {
      const subject = StorageManager.getSubjectById(subjectId);
      if (subject) {
        title.textContent = 'Edit Course';
        document.getElementById('courseId').value = subject.id;
        document.getElementById('courseCode').value = subject.code || '';
        document.getElementById('courseName').value = subject.name || '';
        document.getElementById('courseType').value = subject.type || 'Lecture';
        document.getElementById('courseRoom').value = subject.room || '';
        document.getElementById('courseCredits').value = subject.credits !== undefined ? subject.credits : 4;
        document.getElementById('courseAttended').value = subject.attended || 0;
        document.getElementById('courseTotal').value = subject.total || 0;
        document.getElementById('courseTarget').value = subject.target || 75;
        document.getElementById('courseNotes').value = subject.notes || '';
      }
    } else {
      title.textContent = 'Add New Course';
      document.getElementById('courseId').value = '';
      document.getElementById('courseCredits').value = 4;
      document.getElementById('courseTarget').value = StorageManager.getSettings().defaultTarget || 75;
      document.getElementById('courseAttended').value = 0;
      document.getElementById('courseTotal').value = 0;
    }

    modal.classList.add('active');
  },

  /**
   * Open Course Action Menu
   */
  openCourseMenu(subjectId) {
    const subject = StorageManager.getSubjectById(subjectId);
    if (!subject) return;

    const opt = prompt(
      `Course: ${subject.code} (${subject.name})\n` +
      `Type number:\n` +
      `1. Edit Course Details\n` +
      `2. View in Calendar\n` +
      `3. Reset Attendance to 0\n` +
      `4. Delete Course completely\n` +
      `5. Cancel`,
      '1'
    );

    if (opt === '1') {
      this.openCourseModal(subjectId);
    } else if (opt === '2') {
      this.viewCourseInCalendar(subjectId);
    } else if (opt === '3') {
      if (confirm(`Reset attendance count for ${subject.code} to 0?`)) {
        StorageManager.saveSubject({ ...subject, attended: 0, total: 0 });
        this.showToast(`Reset ${subject.code} attendance to 0`, 'info');
        this.renderAll();
      }
    } else if (opt === '4') {
      if (confirm(`Delete course ${subject.code} and its timetable slots?`)) {
        StorageManager.deleteSubject(subjectId);
        this.showToast(`Deleted ${subject.code}`, 'danger');
        this.renderAll();
      }
    }
  },

  /**
   * Handle Course Form Submit (supports decimal credits like 1.5, 2.5)
   */
  handleCourseFormSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('courseId').value;
    const code = document.getElementById('courseCode').value.trim().toUpperCase();
    const name = document.getElementById('courseName').value.trim();
    const type = document.getElementById('courseType').value;
    const room = document.getElementById('courseRoom').value.trim();
    const credits = parseFloat(document.getElementById('courseCredits').value || 0);
    const attended = parseInt(document.getElementById('courseAttended').value || 0, 10);
    const total = parseInt(document.getElementById('courseTotal').value || 0, 10);
    const target = parseInt(document.getElementById('courseTarget').value || 75, 10);
    const notes = document.getElementById('courseNotes').value.trim();

    if (!code || !name) {
      this.showToast('Please enter both Course Code and Name', 'warning');
      return;
    }

    if (attended > total) {
      this.showToast('Attended classes cannot be greater than total classes', 'warning');
      return;
    }

    StorageManager.saveSubject({
      id: id || undefined,
      code,
      name,
      type,
      room,
      credits,
      attended,
      total,
      target,
      notes
    });

    document.getElementById('courseModal').classList.remove('active');
    this.showToast(`Saved course ${code}`, 'safe');
    this.playAudio('success');
    this.renderAll();
  },

  /**
   * Open Slot Modal
   */
  openSlotModal() {
    const modal = document.getElementById('slotModal');
    const form = document.getElementById('slotForm');
    const select = document.getElementById('slotSubjectSelect');
    if (!modal || !form || !select) return;

    form.reset();
    const subjects = StorageManager.getSubjects();
    if (subjects.length === 0) {
      this.showToast('Add at least one course before adding timetable slots', 'warning');
      this.openCourseModal();
      return;
    }

    select.innerHTML = subjects.map(s => `<option value="${s.id}">${s.code} - ${s.name}</option>`).join('');
    document.getElementById('slotDay').value = this.selectedDay;

    modal.classList.add('active');
  },

  /**
   * Handle Slot Form Submit
   */
  handleSlotFormSubmit(e) {
    e.preventDefault();
    const subjectId = document.getElementById('slotSubjectSelect').value;
    const day = document.getElementById('slotDay').value;
    const startTime = document.getElementById('slotStartTime').value;
    const endTime = document.getElementById('slotEndTime').value;
    const room = document.getElementById('slotRoom').value.trim();
    const type = document.getElementById('slotType').value;

    if (!subjectId || !startTime || !endTime) {
      this.showToast('Please fill all required slot fields', 'warning');
      return;
    }

    StorageManager.saveTimetableSlot({
      subjectId,
      day,
      startTime,
      endTime,
      room,
      type
    });

    document.getElementById('slotModal').classList.remove('active');
    this.showToast('Timetable slot added', 'safe');
    this.playAudio('success');
    this.renderTimetableList();
    this.renderTodaySchedule();
  },

  /**
   * Open Settings Modal
   */
  openSettingsModal() {
    const modal = document.getElementById('settingsModal');
    if (!modal) return;

    const settings = StorageManager.getSettings();
    document.getElementById('settingOdPolicy').value = settings.odPolicy || 'attended';
    document.getElementById('settingDefaultTarget').value = settings.defaultTarget || 75;
    document.getElementById('settingSemesterEnd').value = settings.semesterEndDate || '2026-11-30';
    document.getElementById('settingSoundToggle').checked = settings.soundEnabled !== false;

    modal.classList.add('active');
  },

  /**
   * Handle Settings Form Submit
   */
  handleSettingsFormSubmit(e) {
    e.preventDefault();
    const odPolicy = document.getElementById('settingOdPolicy').value;
    const defaultTarget = parseInt(document.getElementById('settingDefaultTarget').value || 75, 10);
    const semesterEndDate = document.getElementById('settingSemesterEnd').value;
    const soundEnabled = document.getElementById('settingSoundToggle').checked;

    StorageManager.saveSettings({
      odPolicy,
      defaultTarget,
      semesterEndDate,
      soundEnabled
    });

    document.getElementById('settingsModal').classList.remove('active');
    this.showToast('Settings saved successfully', 'safe');
    this.renderAll();
  },

  /**
   * Open Data Backup & Restore Modal
   */
  openBackupModal() {
    const modal = document.getElementById('backupModal');
    if (!modal) return;

    const jsonBox = document.getElementById('exportJsonBox');
    if (jsonBox) {
      jsonBox.value = StorageManager.exportData();
    }

    modal.classList.add('active');
  },

  /**
   * Download JSON backup file
   */
  downloadBackupFile() {
    const dataStr = StorageManager.exportData();
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance_backup_${new Date().toLocaleDateString('en-CA')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    this.showToast('Backup file downloaded', 'safe');
  },

  /**
   * Handle Import File
   */
  handleImportFile(input) {
    const file = input.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        StorageManager.importData(data);
        document.getElementById('backupModal').classList.remove('active');
        this.showToast('Data restored successfully!', 'safe');
        this.playAudio('success');
        this.renderAll();
      } catch (err) {
        this.showToast('Invalid backup file JSON', 'danger');
      }
    };
    reader.readAsText(file);
  },

  /**
   * Reset to Sample Data
   */
  loadSampleData() {
    if (confirm('Load standard course & timetable presets? This will refresh sample courses.')) {
      StorageManager.loadIITBHUSampleData();
      this.showToast('Sample courses loaded', 'safe');
      this.playAudio('success');
      this.renderAll();
    }
  },

  /**
   * Clear all app data
   */
  clearAllData() {
    if (confirm('CAUTION: This will delete ALL courses, timetable slots, and attendance logs. Continue?')) {
      StorageManager.clearAll();
      this.showToast('All attendance data wiped', 'warning');
      this.renderAll();
    }
  },

  /**
   * Toast notification display
   */
  showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <div class="toast-message">${message}</div>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  },

  /**
   * Subtle Web Audio API sound feedback
   */
  playAudio(type = 'click') {
    const settings = StorageManager.getSettings();
    if (!settings.soundEnabled) return;

    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === 'success') {
        osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
        osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.08); // E5
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
        osc.start();
        osc.stop(ctx.currentTime + 0.25);
      } else {
        osc.frequency.setValueAtTime(440, ctx.currentTime);
        gain.gain.setValueAtTime(0.04, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
        osc.start();
        osc.stop(ctx.currentTime + 0.08);
      }
    } catch (e) {
      // AudioContext might be blocked until user gesture
    }
  },

  /**
   * Share Website URL with friends / classmates
   */
  shareApp() {
    const url = window.location.href.split('#')[0];
    const shareData = {
      title: 'Attendance Tracker | Smart Academic Bunkometer',
      text: 'Check out Attendance Tracker! Track your daily college classes, calculate safe bunks, and view your monthly calendar.',
      url: url
    };

    if (navigator.share) {
      navigator.share(shareData).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(() => {
        this.showToast('Website link copied to clipboard! Share it with your friends.', 'safe');
      }).catch(() => {
        prompt('Copy website link to share:', url);
      });
    } else {
      prompt('Copy website link to share:', url);
    }
  },

  /**
   * PWA Install Prompt Trigger
   */
  triggerPwaInstall() {
    if (window.deferredPwaPrompt) {
      window.deferredPwaPrompt.prompt();
      window.deferredPwaPrompt.userChoice.then((choiceResult) => {
        if (choiceResult.outcome === 'accepted') {
          this.showToast('App installed to your device!', 'safe');
        }
        window.deferredPwaPrompt = null;
        const installBtn = document.getElementById('pwaInstallBtn');
        if (installBtn) installBtn.style.display = 'none';
      });
    } else {
      this.showToast('To install: tap Share / Menu -> "Add to Home Screen" in your browser', 'info');
    }
  }
};

// PWA Deferred Prompt Listener
window.deferredPwaPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  window.deferredPwaPrompt = e;
  const installBtn = document.getElementById('pwaInstallBtn');
  if (installBtn) installBtn.style.display = 'inline-flex';
});

// PWA Service Worker Registration
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      console.log('PWA Service Worker active:', reg.scope);
    }).catch((err) => {
      console.warn('PWA registration:', err);
    });
  });
}

// Launch when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});

