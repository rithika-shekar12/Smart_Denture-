/**
 * DentaGuard AI - Main Application Controller
 * Manages Authentication (Email / Guest), Collapsible Left Drawer,
 * Home Dashboard, Denture Capture, AI Analysis & Score Interpretation,
 * Personalized Recommendations, Maintenance Reminders, Progress Tracking,
 * Patient Profile, and Database Structure Inspector.
 */

(function () {
  const VIEW_TITLES = {
    home: 'Home Dashboard',
    capture: 'Denture Image Capture',
    analysis: 'AI Analysis & Hygiene Score',
    reminders: 'Maintenance Reminder Module',
    progress: 'Progress Tracking Dashboard',
    profile: 'Patient Profile',
    database: 'Database Structure',
  };

  const state = {
    currentView: 'home',
    capturedDataUrl: null,
    capturedSource: null,
    capturedImageEl: null,
    analysisResult: null,
    currentOverlayMode: 'combined',
    cameraStream: null,
    facingMode: 'environment',
    savedCurrentScan: false,
  };

  const $ = (id) => document.getElementById(id);

  function init() {
    bindAuth();
    bindDrawerAndNavigation();
    bindCaptureControls();
    bindAnalysisControls();
    bindReminderControls();
    bindProgressControls();
    bindProfileControls();
    bindDatabaseControls();
    bindSettingsModal();

    if (DentaStore.getActiveUser()) {
      enterAuthenticatedApp();
    } else {
      showAuthScreen();
    }

    startReminderClock();
  }

  /* =========================================================
     1. AUTHENTICATION (EMAIL / CREATE ACCOUNT / GUEST)
     ========================================================= */
  function bindAuth() {
    document.querySelectorAll('.auth-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.auth-tab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        const mode = tab.dataset.authMode;
        $('loginForm').classList.toggle('active', mode === 'login');
        $('registerForm').classList.toggle('active', mode === 'register');
        $('guestForm').classList.toggle('active', mode === 'guest');
        $('authErrorBox').classList.add('hidden');
      });
    });

    $('loginForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const res = DentaStore.signInWithEmail($('loginEmail').value, $('loginPassword').value);
      if (!res.ok) {
        showAuthError(res.error);
        return;
      }
      enterAuthenticatedApp();
    });

    $('registerForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const res = DentaStore.registerWithEmail({
        name: $('regName').value,
        email: $('regEmail').value,
        password: $('regPassword').value,
        age: $('regAge').value,
        gender: $('regGender').value,
        dentureType: $('regDentureType').value,
        durationOfUse: $('regDuration').value,
      });
      if (!res.ok) {
        showAuthError(res.error);
        return;
      }
      enterAuthenticatedApp();
    });

    $('guestForm').addEventListener('submit', (e) => {
      e.preventDefault();
      DentaStore.signInAsGuest({
        name: $('guestName').value,
        age: $('guestAge').value,
        gender: $('guestGender').value,
        dentureType: $('guestDentureType').value,
        durationOfUse: $('guestDuration').value,
      });
      enterAuthenticatedApp();
    });

    $('signOutBtn').addEventListener('click', () => {
      stopCameraStream();
      DentaStore.signOut();
      state.analysisResult = null;
      state.capturedDataUrl = null;
      showAuthScreen();
    });
  }

  function showAuthError(msg) {
    $('authErrorBox').textContent = msg;
    $('authErrorBox').classList.remove('hidden');
  }

  function showAuthScreen() {
    $('authScreen').classList.remove('hidden');
    $('appShell').classList.add('hidden');
    $('appShell').classList.remove('drawer-open');
  }

  function enterAuthenticatedApp() {
    $('authErrorBox').classList.add('hidden');
    $('authScreen').classList.add('hidden');
    $('appShell').classList.remove('hidden');
    syncHeaderAndDrawerUser();
    switchView('home');
  }

  function syncHeaderAndDrawerUser() {
    const user = DentaStore.getActiveUser();
    const profile = DentaStore.getActiveProfile();
    if (!user || !profile) return;

    const initials = profile.full_name
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0] || '')
      .join('')
      .toUpperCase() || 'PT';

    $('drawerAvatar').textContent = initials;
    $('drawerUserName').textContent = profile.full_name;
    $('drawerAuthType').textContent = user.auth_type === 'guest' ? 'Guest Profile' : user.email;
    $('topbarPatientMeta').textContent = `${profile.full_name} • ${profile.denture_type} (${profile.duration_of_use})`;
  }

  /* =========================================================
     2. COLLAPSIBLE LEFT COLUMN DRAWER & VIEW NAVIGATION
     ========================================================= */
  function bindDrawerAndNavigation() {
    $('toggleDrawerBtn').addEventListener('click', () => {
      const open = $('appShell').classList.toggle('drawer-open');
      $('drawerBackdrop').classList.toggle('hidden', !open);
    });

    const closeDrawer = () => {
      $('appShell').classList.remove('drawer-open');
      $('drawerBackdrop').classList.add('hidden');
    };

    $('closeDrawerBtn').addEventListener('click', closeDrawer);
    $('drawerBackdrop').addEventListener('click', closeDrawer);

    document.querySelectorAll('.drawer-nav .nav-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        switchView(btn.dataset.view);
        if (window.innerWidth < 1024) closeDrawer();
      });
    });

    document.querySelectorAll('[data-goto-view]').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.gotoView));
    });

    $('topbarNewScanBtn').addEventListener('click', () => switchView('capture'));
    $('homeStartScanBtn').addEventListener('click', () => switchView('capture'));
    $('topbarBellBtn').addEventListener('click', () => switchView('reminders'));
    $('toastCloseBtn').addEventListener('click', () => $('inAppToast').classList.add('hidden'));
  }

  function switchView(viewName) {
    if (viewName !== 'capture') stopCameraStream();
    state.currentView = viewName;

    document.querySelectorAll('.app-view').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `view-${viewName}`);
    });

    document.querySelectorAll('.drawer-nav .nav-item').forEach((item) => {
      item.classList.toggle('active', item.dataset.view === viewName);
    });

    $('topbarViewTitle').textContent = VIEW_TITLES[viewName] || 'DentaGuard AI';

    if (viewName === 'home') renderHomeDashboard();
    if (viewName === 'analysis') renderAnalysisView();
    if (viewName === 'reminders') renderRemindersView();
    if (viewName === 'progress') renderProgressDashboard();
    if (viewName === 'profile') renderProfileView();
    if (viewName === 'database') renderDatabaseView();

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* =========================================================
     3. HOME DASHBOARD
     ========================================================= */
  function renderHomeDashboard() {
    const profile = DentaStore.getActiveProfile();
    const scans = DentaStore.getUserScans();
    const reminders = DentaStore.getUserReminders();

    const activeRemCount = reminders.filter((r) => r.enabled).length;
    $('activeAlertCount').textContent = String(activeRemCount);

    const latest = scans[scans.length - 1];
    if (latest) {
      const interp = DentaAnalyzer.interpretScore(latest.hygiene_score);
      $('homeCurrentScore').textContent = String(latest.hygiene_score);
      const badge = $('homeScoreStatus');
      badge.textContent = latest.status;
      badge.className = `status-badge ${interp.statusClass}`;
      $('homeScoreSummary').textContent = interp.summary;
      $('homeLastAnalysisDate').textContent = new Date(latest.analyzed_at).toLocaleString([], {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } else {
      $('homeCurrentScore').textContent = '—';
      const badge = $('homeScoreStatus');
      badge.textContent = 'No Scans Yet';
      badge.className = 'status-badge status-good';
      $('homeScoreSummary').textContent = 'Capture or upload a denture image to generate your baseline hygiene score.';
      $('homeLastAnalysisDate').textContent = 'Pending first scan';
    }

    const streak = computeCleaningStreak(scans, reminders);
    $('homeCleaningStreak').textContent = `${streak} Day${streak === 1 ? '' : 's'}`;
    if (profile) {
      $('homeDentureSpec').textContent = `${profile.denture_type} (${profile.duration_of_use})`;
    }

    // Possible Infection Occurrences (clearly visible on Home Dashboard)
    const refScan = latest || { hygiene_score: 75, plaquePct: 6, stainPct: 4, debrisPct: 2 };
    const homeInfections = DentaAnalyzer.computeInfectionOccurrences(
      refScan.hygiene_score,
      refScan.plaquePct,
      refScan.stainPct,
      refScan.debrisPct,
      profile ? profile.denture_type : 'Removable Denture',
      profile ? profile.duration_of_use : '1 – 3 years'
    );
    const hasHigh = homeInfections.some((i) => i.level === 'High Risk');
    const hasMed = homeInfections.some((i) => i.level === 'Moderate Risk');
    const overallBadge = $('homeInfectionOverallBadge');
    overallBadge.textContent = !latest
      ? 'Baseline Screening'
      : hasHigh
      ? 'High Infection Risk'
      : hasMed
      ? 'Moderate Risk Watch'
      : 'Low Infection Risk';
    overallBadge.className = `status-badge ${
      !latest ? 'status-good' : hasHigh ? 'status-poor' : hasMed ? 'status-fair' : 'status-excellent'
    }`;
    renderInfectionCards($('homeInfectionList'), homeInfections);

    // Today's maintenance tasks preview
    const remContainer = $('homeReminderList');
    if (!reminders.length) {
      remContainer.innerHTML = '<p class="muted-note">No reminders scheduled yet.</p>';
    } else {
      remContainer.innerHTML = reminders
        .slice(0, 4)
        .map(
          (r) => `
          <div class="reminder-row">
            <input type="checkbox" ${r.completed_today ? 'checked' : ''} data-home-rem="${r.reminder_id}" />
            <div class="rem-info">
              <strong style="${r.completed_today ? 'text-decoration:line-through;opacity:0.6;' : ''}">${r.task_label}</strong>
              <small>${r.frequency} at ${r.scheduled_time}</small>
            </div>
            <span class="tag">${r.completed_today ? 'Done' : 'Due'}</span>
          </div>`
        )
        .join('');

      remContainer.querySelectorAll('[data-home-rem]').forEach((cb) => {
        cb.addEventListener('change', () => {
          DentaStore.toggleReminderDone(cb.dataset.homeRem);
          renderHomeDashboard();
        });
      });
    }

    DentaCharts.renderDailyScores($('homeQuickChart'), scans);
  }

  function computeCleaningStreak(scans, reminders) {
    const goodScans = scans.filter((s) => s.hygiene_score >= 60).length;
    const completedToday = reminders.some((r) => r.completed_today) ? 1 : 0;
    return scans.length ? goodScans : completedToday;
  }

  /* =========================================================
     4. DENTURE CAPTURE MODULE (CAMERA / UPLOAD / SAMPLES)
     ========================================================= */
  function bindCaptureControls() {
    document.querySelectorAll('.mode-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.mode-tab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        const mode = tab.dataset.captureMode;
        document.querySelectorAll('.capture-pane').forEach((pane) => {
          pane.classList.toggle('active', pane.id === `pane-${mode}`);
        });
        if (mode !== 'camera') stopCameraStream();
      });
    });

    $('startCameraBtn').addEventListener('click', startCamera);
    $('switchCameraBtn').addEventListener('click', () => {
      state.facingMode = state.facingMode === 'environment' ? 'user' : 'environment';
      startCamera();
    });
    $('snapPhotoBtn').addEventListener('click', snapCameraPhoto);
    $('retakePhotoBtn').addEventListener('click', () => {
      $('capturedPreviewCanvas').classList.add('hidden');
      $('retakePhotoBtn').classList.add('hidden');
      startCamera();
    });

    const dropzone = $('uploadDropzone');
    const fileInput = $('imageFileInput');
    fileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) handleUploadedFile(e.target.files[0]);
    });
    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      if (e.dataTransfer.files && e.dataTransfer.files[0]) handleUploadedFile(e.dataTransfer.files[0]);
    });

    document.querySelectorAll('.sample-card').forEach((card) => {
      card.addEventListener('click', () => {
        const tier = card.dataset.sample;
        const dataUrl = DentaAnalyzer.generateSampleDenture(tier);
        const label =
          tier === 'clean' ? 'Sample (Clean)' :
          tier === 'moderate' ? 'Sample (Moderate Plaque)' :
          'Sample (Heavy Biofilm)';
        setCapturedImage(dataUrl, label);
      });
    });

    $('runAiAnalysisBtn').addEventListener('click', executeAiAnalysis);
  }

  async function startCamera() {
    stopCameraStream();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      $('cameraStatusNote').textContent = 'Camera unavailable on this origin. Use Upload File or Sample Specimens.';
      showToast('Camera Unavailable', 'Use Upload File or Sample Specimens to analyze an image.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: state.facingMode, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      state.cameraStream = stream;
      const video = $('cameraVideo');
      video.srcObject = stream;
      video.classList.remove('hidden');
      $('cameraPlaceholder').classList.add('hidden');
      $('capturedPreviewCanvas').classList.add('hidden');

      $('startCameraBtn').classList.add('hidden');
      $('switchCameraBtn').classList.remove('hidden');
      $('snapPhotoBtn').classList.remove('hidden');
      $('retakePhotoBtn').classList.add('hidden');
    } catch {
      $('cameraStatusNote').textContent = 'Camera permission denied or no webcam found. Try Upload File or Sample Specimens.';
      showToast('Camera Blocked', 'Allow camera permission or upload an image file.');
    }
  }

  function stopCameraStream() {
    if (state.cameraStream) {
      state.cameraStream.getTracks().forEach((t) => t.stop());
      state.cameraStream = null;
    }
    const video = $('cameraVideo');
    if (video) {
      video.srcObject = null;
      video.classList.add('hidden');
    }
    $('cameraPlaceholder').classList.remove('hidden');
    $('startCameraBtn').classList.remove('hidden');
    $('switchCameraBtn').classList.add('hidden');
    $('snapPhotoBtn').classList.add('hidden');
  }

  function snapCameraPhoto() {
    const video = $('cameraVideo');
    if (!video.videoWidth) return;
    const canvas = $('capturedPreviewCanvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    stopCameraStream();
    $('cameraPlaceholder').classList.add('hidden');
    canvas.classList.remove('hidden');
    $('retakePhotoBtn').classList.remove('hidden');

    setCapturedImage(dataUrl, 'Live Camera');
  }

  function handleUploadedFile(file) {
    if (!file.type.startsWith('image/')) {
      showToast('Invalid File', 'Please upload a JPG, PNG, or WebP image.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setCapturedImage(reader.result, 'Uploaded File');
    reader.readAsDataURL(file);
  }

  function setCapturedImage(dataUrl, sourceLabel) {
    const img = new Image();
    img.onload = () => {
      state.capturedDataUrl = dataUrl;
      state.capturedSource = sourceLabel;
      state.capturedImageEl = img;
      state.savedCurrentScan = false;

      $('readyPreviewImg').src = dataUrl;
      $('capturedSourceTag').textContent = sourceLabel;
      $('readyImgResolution').textContent = `Resolution: ${img.width} × ${img.height}px`;
      $('capturedReadyCard').classList.remove('hidden');
    };
    img.src = dataUrl;
  }

  async function executeAiAnalysis() {
    if (!state.capturedImageEl) return;
    $('runAiAnalysisBtn').disabled = true;
    $('analysisRunningCard').classList.remove('hidden');

    const bar = $('analysisProgressBar');
    $('analysisStatusTitle').textContent = 'Calibrating & Segmenting Prosthesis...';
    bar.style.width = '30%';
    await wait(280);

    $('analysisStatusTitle').textContent = 'Detecting Plaque Biofilm, Stains & Debris...';
    bar.style.width = '70%';
    await wait(320);

    const profile = DentaStore.getActiveProfile();
    const settings = DentaStore.getSettings();
    const result = await DentaAnalyzer.analyzeDentureImage(state.capturedImageEl, {
      serverMode: settings.serverMode,
      remoteUrl: settings.remoteUrl,
      dentureType: profile ? profile.denture_type : 'Removable Denture',
      durationOfUse: profile ? profile.duration_of_use : '1 – 3 years',
    });

    bar.style.width = '100%';
    $('analysisStatusTitle').textContent = 'Generating Hygiene Score & Recommendations...';
    await wait(240);

    state.analysisResult = result;
    $('analysisRunningCard').classList.add('hidden');
    $('runAiAnalysisBtn').disabled = false;
    bar.style.width = '0%';

    switchView('analysis');
  }

  /* =========================================================
     5. AI ANALYSIS, SCORE INTERPRETATION & RECOMMENDATIONS
     ========================================================= */
  function bindAnalysisControls() {
    document.querySelectorAll('.overlay-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.overlay-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.currentOverlayMode = btn.dataset.overlay;
        if (state.analysisResult) {
          DentaAnalyzer.renderDetectionOverlay(
            $('detectionOverlayCanvas'),
            state.analysisResult,
            state.currentOverlayMode
          );
        }
      });
    });

    $('saveScanToHistoryBtn').addEventListener('click', () => {
      if (!state.analysisResult) return;
      if (!state.savedCurrentScan) {
        DentaStore.addScan(state.analysisResult, state.capturedSource);
        state.savedCurrentScan = true;
        showToast('Scan Saved', `Hygiene Score ${state.analysisResult.hygieneScore}/100 (${state.analysisResult.status}) saved to database.`);
      }
      switchView('progress');
    });
  }

  function renderAnalysisView() {
    const res = state.analysisResult;
    if (!res) {
      $('noAnalysisYetCard').classList.remove('hidden');
      $('analysisResultsContainer').classList.add('hidden');
      return;
    }

    $('noAnalysisYetCard').classList.add('hidden');
    $('analysisResultsContainer').classList.remove('hidden');

    $('analysisConfidenceTag').textContent = `Confidence: ${res.confidence}%`;
    state.currentOverlayMode = 'combined';
    document.querySelectorAll('.overlay-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.overlay === 'combined');
    });
    DentaAnalyzer.renderDetectionOverlay($('detectionOverlayCanvas'), res, 'combined');

    // Score gauge & interpretation
    animateScoreGauge(res.hygieneScore);
    const badge = $('scoreStatusBadge');
    badge.textContent = res.status;
    badge.className = `status-badge large ${res.statusClass}`;
    $('scoreSummaryText').textContent = res.summary;

    $('subPlaqueScore').textContent = `${res.subscores.plaqueFree}/100`;
    $('subStainScore').textContent = `${res.subscores.stainControl}/100`;
    $('subDebrisScore').textContent = `${res.subscores.debrisClear}/100`;

    document.querySelectorAll('.interp-row').forEach((row) => {
      row.classList.toggle('active-tier', row.dataset.tier === res.status);
    });

    // Coverage bars
    $('pctPlaque').textContent = res.plaquePct + '%';
    $('pctStains').textContent = res.stainPct + '%';
    $('pctDebris').textContent = res.debrisPct + '%';
    $('pctClean').textContent = res.cleanPct + '%';

    $('barPlaque').style.width = Math.min(100, res.plaquePct) + '%';
    $('barStains').style.width = Math.min(100, res.stainPct) + '%';
    $('barDebris').style.width = Math.min(100, res.debrisPct) + '%';
    $('barClean').style.width = Math.min(100, res.cleanPct) + '%';

    $('zoneFindingsList').innerHTML = res.zoneFindings
      .map((z) => `<div class="zone-chip"><span>${z.name}</span><strong>${z.pct}% deposits</strong></div>`)
      .join('');

    $('oralRiskGrid').innerHTML = res.risks
      .map((r) => `<div class="risk-row"><span>${r.name}</span><span class="risk-level ${r.cls}">${r.label}</span></div>`)
      .join('');

    renderInfectionCards($('analysisInfectionList'), res.infections);

    // Recommendations
    const profile = DentaStore.getActiveProfile();
    $('recDentureTag').textContent = profile ? profile.denture_type : 'Tailored Plan';
    $('educationAlertBox').classList.toggle('hidden', res.hygieneScore >= 60);
    $('recommendationsList').innerHTML = res.recommendations
      .map(
        (rec) => `
        <div class="rec-item">
          <div class="rec-icon">${rec.icon}</div>
          <div>
            <strong>${rec.title}</strong>
            <p>${rec.text}</p>
          </div>
        </div>`
      )
      .join('');
  }

  function animateScoreGauge(score) {
    const arc = $('scoreGaugeArc');
    const circumference = 2 * Math.PI * 74;
    const offset = circumference - (score / 100) * circumference;

    arc.style.stroke =
      score >= 80 ? '#059669' :
      score >= 60 ? '#0284c7' :
      score >= 40 ? '#d97706' :
      '#e11d48';
    arc.style.strokeDasharray = String(circumference);
    arc.style.strokeDashoffset = String(circumference);

    requestAnimationFrame(() => {
      arc.style.strokeDashoffset = String(offset);
    });

    const numEl = $('scoreNumberDisplay');
    let cur = 0;
    const step = Math.max(1, Math.ceil(score / 24));
    const timer = setInterval(() => {
      cur = Math.min(score, cur + step);
      numEl.textContent = String(cur);
      if (cur >= score) clearInterval(timer);
    }, 22);
  }

  /* =========================================================
     6. MAINTENANCE REMINDER MODULE
     ========================================================= */
  function bindReminderControls() {
    $('addReminderForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const label = $('newReminderLabel').value.trim();
      const time = $('newReminderTime').value;
      const freq = $('newReminderFreq').value;
      if (!label || !time) return;
      DentaStore.addReminder(label, time, freq);
      $('newReminderLabel').value = '';
      renderRemindersView();
      showToast('Reminder Scheduled', `"${label}" (${freq}) set for ${time}.`);
    });

    $('testReminderBtn').addEventListener('click', () => {
      triggerCleaningAlert('Nighttime Effervescent Tablet Soak', 'Time to brush and soak your denture for 15 minutes.');
    });

    $('enableBrowserNotifyBtn').addEventListener('click', async () => {
      if (!('Notification' in window)) {
        showToast('In-App Alerts Active', 'Browser notification API is unavailable; alerts appear in-app.');
        return;
      }
      const perm = await Notification.requestPermission();
      showToast(
        perm === 'granted' ? 'Notifications Enabled' : 'In-App Alerts Active',
        perm === 'granted'
          ? 'System notifications will alert you when maintenance tasks are due.'
          : 'Permission not granted; reminders will appear inside the app.'
      );
    });
  }

  function renderRemindersView() {
    const reminders = DentaStore.getUserReminders();
    $('activeAlertCount').textContent = String(reminders.filter((r) => r.enabled).length);

    $('reminderList').innerHTML = reminders
      .map(
        (rem) => `
        <div class="reminder-row">
          <input type="checkbox" ${rem.completed_today ? 'checked' : ''} data-rem-done="${rem.reminder_id}" title="Mark completed today" />
          <div class="rem-info">
            <strong style="${rem.completed_today ? 'text-decoration:line-through;opacity:0.6;' : ''}">${rem.task_label}</strong>
            <small>${rem.frequency} at ${rem.scheduled_time} • ${rem.completed_today ? 'Completed today' : 'Pending'}</small>
          </div>
          <div class="rem-actions">
            <input type="checkbox" class="toggle-switch" ${rem.enabled ? 'checked' : ''} data-rem-toggle="${rem.reminder_id}" />
            <button class="btn-outline-sm danger" data-rem-del="${rem.reminder_id}" type="button">✕</button>
          </div>
        </div>`
      )
      .join('');

    $('reminderList').querySelectorAll('[data-rem-done]').forEach((cb) => {
      cb.addEventListener('change', () => {
        DentaStore.toggleReminderDone(cb.dataset.remDone);
        renderRemindersView();
      });
    });

    $('reminderList').querySelectorAll('[data-rem-toggle]').forEach((sw) => {
      sw.addEventListener('change', () => {
        DentaStore.toggleReminderEnabled(sw.dataset.remToggle, sw.checked);
        renderRemindersView();
      });
    });

    $('reminderList').querySelectorAll('[data-rem-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        DentaStore.deleteReminder(btn.dataset.remDel);
        renderRemindersView();
      });
    });
  }

  function triggerCleaningAlert(title, message) {
    showToast(title, message);
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(`DentaGuard AI: ${title}`, { body: message });
    }
  }

  function startReminderClock() {
    let lastChecked = '';
    setInterval(() => {
      if (!DentaStore.getActiveUser()) return;
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      if (hhmm === lastChecked) return;
      lastChecked = hhmm;

      DentaStore.getUserReminders().forEach((r) => {
        if (r.enabled && !r.completed_today && r.scheduled_time === hhmm) {
          triggerCleaningAlert('Denture Maintenance Due', r.task_label);
        }
      });
    }, 15000);
  }

  /* =========================================================
     7. PROGRESS TRACKING DASHBOARD (DAILY / WEEKLY / MONTHLY)
     ========================================================= */
  function bindProgressControls() {
    $('exportReportBtn').addEventListener('click', () => {
      const csv = DentaStore.exportCsv();
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'dentaguard-hygiene-progress.csv';
      a.click();
      URL.revokeObjectURL(url);
      showToast('CSV Exported', 'Progress history report downloaded.');
    });

    $('resetHistoryBtn').addEventListener('click', () => {
      DentaStore.resetDemoDatabase();
      state.savedCurrentScan = false;
      syncHeaderAndDrawerUser();
      renderProgressDashboard();
      showToast('Demo Data Restored', '30-day clinical demo history reset.');
    });
  }

  function renderProgressDashboard() {
    const scans = DentaStore.getUserScans();
    const reminders = DentaStore.getUserReminders();

    const latest = scans[scans.length - 1];
    const prev = scans[scans.length - 2];

    $('kpiLatestScore').textContent = latest ? `${latest.hygiene_score}/100 (${latest.status})` : '—';
    if (latest && prev) {
      const diff = latest.hygiene_score - prev.hygiene_score;
      $('kpiDelta').textContent = diff >= 0 ? `+${diff} pts vs previous` : `${diff} pts vs previous`;
    } else {
      $('kpiDelta').textContent = latest ? 'Baseline scan' : 'No scans yet';
    }

    const avg = scans.length
      ? Math.round(scans.reduce((s, r) => s + r.hygiene_score, 0) / scans.length)
      : 0;
    $('kpiAvgScore').textContent = scans.length ? `${avg}/100` : '—';
    $('kpiTotalScans').textContent = `${scans.length} total scans`;

    const enabledRem = reminders.filter((r) => r.enabled);
    const doneRem = enabledRem.filter((r) => r.completed_today);
    const compPct = enabledRem.length ? Math.round((doneRem.length / enabledRem.length) * 100) : 100;
    $('kpiStreak').textContent = `${computeCleaningStreak(scans, reminders)} Days`;
    $('kpiCompliance').textContent = `${compPct}% tasks completed today`;

    DentaCharts.renderDailyScores($('dailyScoresChart'), scans);
    DentaCharts.renderWeeklyTrends($('weeklyTrendsChart'), scans);
    DentaCharts.renderMonthlyGraph($('monthlyImprovementChart'), scans);

    $('logCountTag').textContent = `${scans.length} records`;
    $('historyLogList').innerHTML = [...scans]
      .reverse()
      .map((s) => {
        const bg =
          s.hygiene_score >= 80 ? '#d1fae5;color:#059669' :
          s.hygiene_score >= 60 ? '#e0f2fe;color:#0284c7' :
          s.hygiene_score >= 40 ? '#fef3c7;color:#b45309' :
          '#ffe4e6;color:#e11d48';
        return `
          <div class="history-item">
            <div class="history-score-pill" style="background:${bg}">${s.hygiene_score}</div>
            <div class="history-info">
              <strong>${s.status} • ${new Date(s.analyzed_at).toLocaleDateString()}</strong>
              <small>Plaque ${s.plaquePct}% • Stains ${s.stainPct}% • Debris ${s.debrisPct}% (${s.image_source})</small>
            </div>
          </div>`;
      })
      .join('');
  }

  /* =========================================================
     8. PATIENT PROFILE & DATABASE STRUCTURE VIEWS
     ========================================================= */
  function bindProfileControls() {
    $('profileEditForm').addEventListener('submit', (e) => {
      e.preventDefault();
      DentaStore.updateProfile({
        full_name: $('profName').value.trim() || 'Patient',
        age: Number($('profAge').value) || 60,
        gender: $('profGender').value,
        denture_type: $('profDentureType').value,
        duration_of_use: $('profDuration').value,
      });
      syncHeaderAndDrawerUser();
      showToast('Profile Updated', 'Patient demographic and denture usage details saved.');
    });
  }

  function renderProfileView() {
    const user = DentaStore.getActiveUser();
    const profile = DentaStore.getActiveProfile();
    if (!user || !profile) return;

    $('profName').value = profile.full_name;
    $('profEmail').value = user.auth_type === 'guest' ? 'Guest Profile Session' : user.email;
    $('profAge').value = profile.age;
    $('profGender').value = profile.gender;
    $('profDentureType').value = profile.denture_type;
    $('profDuration').value = profile.duration_of_use;
  }

  let activeDbTab = 'patient_profiles';

  function bindDatabaseControls() {
    document.querySelectorAll('#dbRecordTabs .db-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('#dbRecordTabs .db-tab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        activeDbTab = tab.dataset.dbTable;
        renderDatabaseTablePreview();
      });
    });

    $('exportDbJsonBtn').addEventListener('click', () => {
      const csv = DentaStore.exportCsv();
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'dentaguard-patient-records.csv';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Records Downloaded', 'Patient clinical records exported as CSV.');
    });
  }

  function renderDatabaseView() {
    const tables = DentaStore.getDatabaseTables();
    const summaryItems = [
      { label: 'Registered Patients', count: (tables.patient_profiles || []).length },
      { label: 'Recorded Scans', count: (tables.denture_scans || []).length },
      { label: 'Care Recommendations', count: (tables.recommendations || []).length },
      { label: 'Scheduled Reminders', count: (tables.maintenance_reminders || []).length },
    ];

    $('dbSummaryStrip').innerHTML = summaryItems
      .map((item) => `<div class="db-stat-box"><small>${item.label}</small><strong>${item.count}</strong></div>`)
      .join('');

    renderDatabaseTablePreview();
  }

  function renderDatabaseTablePreview() {
    const tables = DentaStore.getDatabaseTables();
    const wrap = $('dbHumanTableWrap');
    const rows = tables[activeDbTab] || [];
    $('dbRowCountTag').textContent = `${rows.length} record${rows.length === 1 ? '' : 's'}`;

    if (!rows.length) {
      wrap.innerHTML = '<p style="padding:20px;text-align:center;color:#64748b;font-size:0.84rem;">No records found in this section yet.</p>';
      return;
    }

    const userMap = new Map((tables.users || []).map((u) => [u.user_id, u]));
    const profileMap = new Map((tables.patient_profiles || []).map((p) => [p.user_id, p]));
    const scanMap = new Map((tables.denture_scans || []).map((s) => [s.scan_id, s]));

    let headers = [];
    let bodyRows = [];

    if (activeDbTab === 'patient_profiles') {
      headers = ['Patient Name', 'Account / Email', 'Age', 'Gender', 'Denture Type', 'Duration of Use'];
      bodyRows = rows.map((p) => {
        const u = userMap.get(p.user_id);
        const acct = u && u.email ? u.email : 'Guest Profile';
        return [p.full_name, acct, p.age, p.gender, p.denture_type, p.duration_of_use];
      });
    } else if (activeDbTab === 'denture_scans') {
      headers = ['Date & Time', 'Patient', 'Hygiene Score', 'Status', 'Capture Source'];
      bodyRows = [...rows].reverse().map((s) => {
        const p = profileMap.get(s.user_id);
        const interp = DentaAnalyzer.interpretScore(s.hygiene_score);
        return [
          new Date(s.analyzed_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }),
          p ? p.full_name : 'Patient',
          `${s.hygiene_score} / 100`,
          `<span class="status-badge ${interp.statusClass}">${s.status}</span>`,
          s.image_source,
        ];
      });
    } else if (activeDbTab === 'plaque_metrics') {
      headers = ['Scan Date', 'Plaque Biofilm', 'Extrinsic Stains', 'Surface Debris', 'Clean Area'];
      bodyRows = [...rows].reverse().map((m) => {
        const s = scanMap.get(m.scan_id);
        return [
          s ? new Date(s.analyzed_at).toLocaleDateString() : '—',
          `${m.plaque_pct}%`,
          `${m.stain_pct}%`,
          `${m.debris_pct}%`,
          `${m.clean_pct}%`,
        ];
      });
    } else if (activeDbTab === 'recommendations') {
      headers = ['Scan Date', 'Priority', 'Recommendation Title', 'Clinical Guidance'];
      bodyRows = [...rows].reverse().map((r) => {
        const s = scanMap.get(r.scan_id);
        return [
          s ? new Date(s.analyzed_at).toLocaleDateString() : '—',
          r.priority,
          r.title,
          `<span class="wrap-cell">${r.details}</span>`,
        ];
      });
    } else if (activeDbTab === 'maintenance_reminders') {
      headers = ['Patient', 'Care Task', 'Time', 'Frequency', 'Active', 'Completed Today'];
      bodyRows = rows.map((r) => {
        const p = profileMap.get(r.user_id);
        return [
          p ? p.full_name : 'Patient',
          r.task_label,
          r.scheduled_time,
          r.frequency,
          r.enabled ? 'Yes' : 'Paused',
          r.completed_today ? 'Completed' : 'Pending',
        ];
      });
    }

    wrap.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr>
        </thead>
        <tbody>
          ${bodyRows
            .map(
              (cells) =>
                `<tr>${cells
                  .map((c, idx) => `<td class="${activeDbTab === 'recommendations' && idx === 3 ? 'wrap-cell' : ''}">${c}</td>`)
                  .join('')}</tr>`
            )
            .join('')}
        </tbody>
      </table>`;
  }

  function renderInfectionCards(container, infections) {
    container.innerHTML = infections
      .map(
        (inf) => `
        <div class="infection-card ${inf.cls}">
          <div class="infection-card-top">
            <strong>${inf.name}</strong>
            <span class="inf-badge">${inf.level}</span>
          </div>
          <div class="inf-pathogen">${inf.pathogen}</div>
          <div class="inf-detail"><strong>Cause:</strong> ${inf.trigger}</div>
          <div class="inf-detail"><strong>Watch for:</strong> ${inf.symptoms}</div>
        </div>`
      )
      .join('');
  }

  /* =========================================================
     9. SETTINGS MODAL & UTILITIES
     ========================================================= */
  function bindSettingsModal() {
    $('topbarSettingsBtn').addEventListener('click', () => {
      const settings = DentaStore.getSettings();
      $('aiServerModeSelect').value = settings.serverMode;
      $('remoteEndpointInput').value = settings.remoteUrl || '';
      $('remoteEndpointWrap').classList.toggle('hidden', settings.serverMode !== 'remote');
      $('settingsModal').classList.remove('hidden');
    });

    $('closeSettingsBtn').addEventListener('click', () => $('settingsModal').classList.add('hidden'));
    $('aiServerModeSelect').addEventListener('change', (e) => {
      $('remoteEndpointWrap').classList.toggle('hidden', e.target.value !== 'remote');
    });
    $('saveSettingsBtn').addEventListener('click', () => {
      DentaStore.updateSettings({
        serverMode: $('aiServerModeSelect').value,
        remoteUrl: $('remoteEndpointInput').value.trim(),
      });
      $('settingsModal').classList.add('hidden');
      showToast('Settings Saved', 'AI analysis endpoint configuration updated.');
    });
  }

  let toastTimer = null;
  function showToast(title, message) {
    $('toastTitle').textContent = title;
    $('toastMessage').textContent = message;
    $('inAppToast').classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      $('inAppToast').classList.add('hidden');
    }, 4500);
  }

  function wait(ms) {
    return new Promise((res) => setTimeout(res, ms));
  }

  document.addEventListener('DOMContentLoaded', init);
})();
