/**
 * DentaGuard AI - Normalized Client-Side Database & Session Store
 * Relational Tables:
 *  - users
 *  - patient_profiles
 *  - denture_scans
 *  - plaque_metrics
 *  - recommendations
 *  - maintenance_reminders
 */

window.DentaStore = (function () {
  const DB_KEY = 'dentaguard_relational_db_v2';

  function daysAgoIso(days) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString();
  }

  function scoreStatus(score) {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Poor';
  }

  function createSeedDb() {
    const demoUserId = 'usr-demo-01';
    const demoProfileId = 'prof-demo-01';

    // 14 longitudinal scans spanning 28 days showing realistic clinical improvement
    const seedPoints = [
      { daysAgo: 28, score: 38, plaque: 28.4, stain: 17.5, debris: 9.2, source: 'Clinic Baseline' },
      { daysAgo: 25, score: 44, plaque: 24.1, stain: 15.8, debris: 7.4, source: 'Mobile Camera' },
      { daysAgo: 22, score: 51, plaque: 20.6, stain: 13.4, debris: 5.9, source: 'Mobile Camera' },
      { daysAgo: 19, score: 56, plaque: 17.9, stain: 11.8, debris: 4.5, source: 'Mobile Camera' },
      { daysAgo: 16, score: 62, plaque: 15.2, stain: 10.1, debris: 3.8, source: 'Mobile Camera' },
      { daysAgo: 13, score: 66, plaque: 13.4, stain: 9.0, debris: 3.1, source: 'Mobile Camera' },
      { daysAgo: 10, score: 71, plaque: 11.2, stain: 7.9, debris: 2.5, source: 'Mobile Camera' },
      { daysAgo: 8, score: 75, plaque: 9.6, stain: 6.8, debris: 2.1, source: 'Mobile Camera' },
      { daysAgo: 6, score: 78, plaque: 8.4, stain: 5.9, debris: 1.7, source: 'Mobile Camera' },
      { daysAgo: 4, score: 82, plaque: 6.5, stain: 4.8, debris: 1.4, source: 'Mobile Camera' },
      { daysAgo: 3, score: 84, plaque: 5.8, stain: 4.3, debris: 1.2, source: 'Mobile Camera' },
      { daysAgo: 2, score: 87, plaque: 4.6, stain: 3.6, debris: 0.9, source: 'Mobile Camera' },
      { daysAgo: 1, score: 90, plaque: 3.5, stain: 2.8, debris: 0.7, source: 'Mobile Camera' },
    ];

    const denture_scans = [];
    const plaque_metrics = [];
    const recommendations = [];

    seedPoints.forEach((pt, idx) => {
      const scanId = `scan-${100 + idx}`;
      const status = scoreStatus(pt.score);
      denture_scans.push({
        scan_id: scanId,
        user_id: demoUserId,
        hygiene_score: pt.score,
        status,
        image_source: pt.source,
        analyzed_at: daysAgoIso(pt.daysAgo),
      });

      const cleanPct = Number(Math.max(5, 100 - (pt.plaque + pt.stain + pt.debris)).toFixed(1));
      plaque_metrics.push({
        metric_id: `met-${100 + idx}`,
        scan_id: scanId,
        plaque_pct: pt.plaque,
        stain_pct: pt.stain,
        debris_pct: pt.debris,
        clean_pct: cleanPct,
      });

      if (idx === seedPoints.length - 1) {
        recommendations.push({
          rec_id: `rec-${100 + idx}`,
          scan_id: scanId,
          priority: 'Maintenance',
          title: 'Continue Soft-Bristle Brushing & Overnight Soak',
          details: 'Hygiene score is Excellent (90/100). Maintain daily non-abrasive cleaning and overnight soaking.',
        });
      }
    });

    return {
      session: {
        activeUserId: null, // Shows Auth screen initially until signed in
      },
      settings: {
        serverMode: 'local',
        remoteUrl: '',
      },
      tables: {
        users: [
          {
            user_id: demoUserId,
            email: 'rajeshwari.s@example.com',
            password_hash: 'dentaguard123',
            auth_type: 'email',
            created_at: daysAgoIso(30),
          },
        ],
        patient_profiles: [
          {
            profile_id: demoProfileId,
            user_id: demoUserId,
            full_name: 'Rajeshwari Sharma',
            age: 64,
            gender: 'Female',
            denture_type: 'Complete Upper & Lower Acrylic',
            duration_of_use: '3 – 5 years',
            updated_at: daysAgoIso(1),
          },
        ],
        denture_scans,
        plaque_metrics,
        recommendations,
        maintenance_reminders: [
          {
            reminder_id: 'rem-1',
            user_id: demoUserId,
            task_label: 'Morning Water Rinse & Soft Denture Brush',
            scheduled_time: '08:00',
            frequency: 'Daily',
            enabled: true,
            completed_today: true,
          },
          {
            reminder_id: 'rem-2',
            user_id: demoUserId,
            task_label: 'Post-Meal Running Water Debris Rinse',
            scheduled_time: '13:30',
            frequency: 'Daily',
            enabled: true,
            completed_today: false,
          },
          {
            reminder_id: 'rem-3',
            user_id: demoUserId,
            task_label: 'Nighttime Effervescent Peroxide Tablet Soak',
            scheduled_time: '21:30',
            frequency: 'Daily',
            enabled: true,
            completed_today: false,
          },
          {
            reminder_id: 'rem-4',
            user_id: demoUserId,
            task_label: 'Palate & Oral Mucosa Gentle Brush',
            scheduled_time: '21:45',
            frequency: 'Daily',
            enabled: false,
            completed_today: false,
          },
        ],
      },
    };
  }

  let db = loadDb();

  function loadDb() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (!raw) return createSeedDb();
      const parsed = JSON.parse(raw);
      if (!parsed.tables || !parsed.tables.users) return createSeedDb();
      return parsed;
    } catch {
      return createSeedDb();
    }
  }

  function saveDb() {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch (e) {
      console.warn('Unable to persist DB:', e);
    }
  }

  function getActiveUser() {
    const uid = db.session.activeUserId;
    if (!uid) return null;
    return db.tables.users.find((u) => u.user_id === uid) || null;
  }

  function getActiveProfile() {
    const uid = db.session.activeUserId;
    if (!uid) return null;
    return db.tables.patient_profiles.find((p) => p.user_id === uid) || null;
  }

  function signInWithEmail(email, password) {
    const cleanEmail = email.trim().toLowerCase();
    const user = db.tables.users.find(
      (u) => u.auth_type === 'email' && u.email.toLowerCase() === cleanEmail && u.password_hash === password
    );
    if (!user) {
      return { ok: false, error: 'Invalid email or password. Try the pre-filled demo credentials or create an account.' };
    }
    db.session.activeUserId = user.user_id;
    saveDb();
    return { ok: true, user };
  }

  function registerWithEmail({ name, email, password, age, gender, dentureType, durationOfUse }) {
    const cleanEmail = email.trim().toLowerCase();
    const exists = db.tables.users.some((u) => u.email && u.email.toLowerCase() === cleanEmail);
    if (exists) {
      return { ok: false, error: 'An account with this email already exists. Please sign in instead.' };
    }

    const userId = 'usr-' + Date.now();
    db.tables.users.push({
      user_id: userId,
      email: cleanEmail,
      password_hash: password,
      auth_type: 'email',
      created_at: new Date().toISOString(),
    });

    db.tables.patient_profiles.push({
      profile_id: 'prof-' + Date.now(),
      user_id: userId,
      full_name: name.trim(),
      age: Number(age),
      gender,
      denture_type: dentureType,
      duration_of_use: durationOfUse,
      updated_at: new Date().toISOString(),
    });

    seedDefaultRemindersForUser(userId);
    db.session.activeUserId = userId;
    saveDb();
    return { ok: true };
  }

  function signInAsGuest({ name, age, gender, dentureType, durationOfUse }) {
    const userId = 'guest-' + Date.now();
    db.tables.users.push({
      user_id: userId,
      email: null,
      password_hash: null,
      auth_type: 'guest',
      created_at: new Date().toISOString(),
    });

    db.tables.patient_profiles.push({
      profile_id: 'prof-' + Date.now(),
      user_id: userId,
      full_name: (name && name.trim()) || 'Guest Patient',
      age: Number(age),
      gender,
      denture_type: dentureType,
      duration_of_use: durationOfUse,
      updated_at: new Date().toISOString(),
    });

    seedDefaultRemindersForUser(userId);
    db.session.activeUserId = userId;
    saveDb();
    return { ok: true };
  }

  function seedDefaultRemindersForUser(userId) {
    db.tables.maintenance_reminders.push(
      {
        reminder_id: 'rem-' + Date.now() + '-1',
        user_id: userId,
        task_label: 'Morning Water Rinse & Soft Denture Brush',
        scheduled_time: '08:00',
        frequency: 'Daily',
        enabled: true,
        completed_today: false,
      },
      {
        reminder_id: 'rem-' + Date.now() + '-2',
        user_id: userId,
        task_label: 'Nighttime Effervescent Tablet Soak',
        scheduled_time: '21:30',
        frequency: 'Daily',
        enabled: true,
        completed_today: false,
      }
    );
  }

  function signOut() {
    db.session.activeUserId = null;
    saveDb();
  }

  function updateProfile(patch) {
    const profile = getActiveProfile();
    if (!profile) return;
    Object.assign(profile, patch, { updated_at: new Date().toISOString() });
    saveDb();
  }

  function getUserScans() {
    const uid = db.session.activeUserId;
    if (!uid) return [];
    const scans = db.tables.denture_scans.filter((s) => s.user_id === uid);
    return scans.map((s) => {
      const m = db.tables.plaque_metrics.find((pm) => pm.scan_id === s.scan_id) || {
        plaque_pct: 0,
        stain_pct: 0,
        debris_pct: 0,
        clean_pct: 100,
      };
      return {
        ...s,
        plaquePct: m.plaque_pct,
        stainPct: m.stain_pct,
        debrisPct: m.debris_pct,
        cleanPct: m.clean_pct,
      };
    });
  }

  function addScan(analysis, source) {
    const uid = db.session.activeUserId;
    if (!uid) return null;
    const scanId = 'scan-' + Date.now();
    const scanRow = {
      scan_id: scanId,
      user_id: uid,
      hygiene_score: analysis.hygieneScore,
      status: analysis.status,
      image_source: source || 'Camera',
      analyzed_at: new Date().toISOString(),
    };
    db.tables.denture_scans.push(scanRow);

    db.tables.plaque_metrics.push({
      metric_id: 'met-' + Date.now(),
      scan_id: scanId,
      plaque_pct: analysis.plaquePct,
      stain_pct: analysis.stainPct,
      debris_pct: analysis.debrisPct,
      clean_pct: analysis.cleanPct,
    });

    analysis.recommendations.forEach((rec, idx) => {
      db.tables.recommendations.push({
        rec_id: `rec-${Date.now()}-${idx}`,
        scan_id: scanId,
        priority: analysis.hygieneScore < 60 ? 'High' : 'Standard',
        title: rec.title,
        details: rec.text,
      });
    });

    saveDb();
    return scanRow;
  }

  function getUserReminders() {
    const uid = db.session.activeUserId;
    if (!uid) return [];
    return db.tables.maintenance_reminders.filter((r) => r.user_id === uid);
  }

  function addReminder(label, time, frequency) {
    const uid = db.session.activeUserId;
    if (!uid) return;
    db.tables.maintenance_reminders.push({
      reminder_id: 'rem-' + Date.now(),
      user_id: uid,
      task_label: label,
      scheduled_time: time,
      frequency: frequency || 'Daily',
      enabled: true,
      completed_today: false,
    });
    saveDb();
  }

  function toggleReminderEnabled(reminderId, enabled) {
    const r = db.tables.maintenance_reminders.find((x) => x.reminder_id === reminderId);
    if (r) {
      r.enabled = enabled;
      saveDb();
    }
  }

  function toggleReminderDone(reminderId) {
    const r = db.tables.maintenance_reminders.find((x) => x.reminder_id === reminderId);
    if (r) {
      r.completed_today = !r.completed_today;
      saveDb();
    }
  }

  function deleteReminder(reminderId) {
    db.tables.maintenance_reminders = db.tables.maintenance_reminders.filter((x) => x.reminder_id !== reminderId);
    saveDb();
  }

  function getSettings() {
    return db.settings;
  }

  function updateSettings(patch) {
    db.settings = { ...db.settings, ...patch };
    saveDb();
  }

  function resetDemoDatabase() {
    const activeId = db.session.activeUserId;
    db = createSeedDb();
    db.session.activeUserId = activeId && db.tables.users.some((u) => u.user_id === activeId)
      ? activeId
      : 'usr-demo-01';
    saveDb();
  }

  function getDatabaseTables() {
    return db.tables;
  }

  function getSchemaDefinition() {
    return [
      {
        table: 'users',
        pk: 'user_id',
        cols: [
          ['user_id', 'VARCHAR PK'],
          ['email', 'VARCHAR NULL'],
          ['password_hash', 'VARCHAR NULL'],
          ['auth_type', 'ENUM(email, guest)'],
          ['created_at', 'TIMESTAMP'],
        ],
      },
      {
        table: 'patient_profiles',
        pk: 'profile_id',
        cols: [
          ['profile_id', 'VARCHAR PK'],
          ['user_id', 'VARCHAR FK'],
          ['full_name', 'VARCHAR'],
          ['age', 'INTEGER'],
          ['gender', 'VARCHAR'],
          ['denture_type', 'VARCHAR'],
          ['duration_of_use', 'VARCHAR'],
        ],
      },
      {
        table: 'denture_scans',
        pk: 'scan_id',
        cols: [
          ['scan_id', 'VARCHAR PK'],
          ['user_id', 'VARCHAR FK'],
          ['hygiene_score', 'INTEGER (0-100)'],
          ['status', 'ENUM(Excellent..Poor)'],
          ['image_source', 'VARCHAR'],
          ['analyzed_at', 'TIMESTAMP'],
        ],
      },
      {
        table: 'plaque_metrics',
        pk: 'metric_id',
        cols: [
          ['metric_id', 'VARCHAR PK'],
          ['scan_id', 'VARCHAR FK'],
          ['plaque_pct', 'DECIMAL(5,1)'],
          ['stain_pct', 'DECIMAL(5,1)'],
          ['debris_pct', 'DECIMAL(5,1)'],
          ['clean_pct', 'DECIMAL(5,1)'],
        ],
      },
      {
        table: 'recommendations',
        pk: 'rec_id',
        cols: [
          ['rec_id', 'VARCHAR PK'],
          ['scan_id', 'VARCHAR FK'],
          ['priority', 'VARCHAR'],
          ['title', 'VARCHAR'],
          ['details', 'TEXT'],
        ],
      },
      {
        table: 'maintenance_reminders',
        pk: 'reminder_id',
        cols: [
          ['reminder_id', 'VARCHAR PK'],
          ['user_id', 'VARCHAR FK'],
          ['task_label', 'VARCHAR'],
          ['scheduled_time', 'TIME'],
          ['frequency', 'VARCHAR'],
          ['enabled', 'BOOLEAN'],
          ['completed_today', 'BOOLEAN'],
        ],
      },
    ];
  }

  function exportCsv() {
    const profile = getActiveProfile();
    const scans = getUserScans();
    const headers = ['Analyzed At', 'Patient Name', 'Age', 'Gender', 'Denture Type', 'Duration of Use', 'Hygiene Score', 'Status', 'Plaque %', 'Stains %', 'Debris %', 'Source'];
    const rows = scans.map((s) => [
      new Date(s.analyzed_at).toLocaleString(),
      `"${profile ? profile.full_name : ''}"`,
      profile ? profile.age : '',
      profile ? profile.gender : '',
      `"${profile ? profile.denture_type : ''}"`,
      `"${profile ? profile.duration_of_use : ''}"`,
      s.hygiene_score,
      s.status,
      s.plaquePct,
      s.stainPct,
      s.debrisPct,
      `"${s.image_source}"`,
    ]);
    return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  }

  return {
    getActiveUser,
    getActiveProfile,
    signInWithEmail,
    registerWithEmail,
    signInAsGuest,
    signOut,
    updateProfile,
    getUserScans,
    addScan,
    getUserReminders,
    addReminder,
    toggleReminderEnabled,
    toggleReminderDone,
    deleteReminder,
    getSettings,
    updateSettings,
    resetDemoDatabase,
    getDatabaseTables,
    getSchemaDefinition,
    exportCsv,
    scoreStatus,
  };
})();
