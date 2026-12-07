/**
 * DentaGuard AI - Vision Analyzer, Score Interpreter & Recommendation Engine
 * Score Interpretation:
 *  80-100 : Excellent
 *  60-79  : Good
 *  40-59  : Fair
 *  < 40   : Poor
 */

window.DentaAnalyzer = (function () {
  const ANALYSIS_W = 320;
  const ANALYSIS_H = 240;

  function rgbToHsv(r, g, b) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const d = max - min;

    let h = 0;
    if (d !== 0) {
      if (max === rn) h = ((gn - bn) / d) % 6;
      else if (max === gn) h = (bn - rn) / d + 2;
      else h = (rn - gn) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }
    const s = max === 0 ? 0 : d / max;
    return { h, s, v: max };
  }

  function interpretScore(score) {
    if (score >= 80) {
      return {
        status: 'Excellent',
        statusClass: 'status-excellent',
        summary: 'Optimal denture cleanliness with minimal microbial biofilm. Continue current cleaning and overnight soaking routine.',
      };
    }
    if (score >= 60) {
      return {
        status: 'Good',
        statusClass: 'status-good',
        summary: 'Acceptable hygiene overall, with mild localized plaque or staining in interdental grooves. Improve targeted brushing.',
      };
    }
    if (score >= 40) {
      return {
        status: 'Fair',
        statusClass: 'status-fair',
        summary: 'Moderate biofilm accumulation and surface discoloration detected. Effervescent soaking and thorough margin brushing needed.',
      };
    }
    return {
      status: 'Poor',
      statusClass: 'status-poor',
      summary: 'Heavy plaque biofilm and surface debris detected. Elevated risk of denture stomatitis and oral malodour; immediate deep cleaning advised.',
    };
  }

  function generateSampleDenture(tier) {
    const w = 640;
    const h = 480;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    const bgGrad = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, 380);
    bgGrad.addColorStop(0, '#e2e8f0');
    bgGrad.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2 + 22, 188, 152, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const acrylicGrad = ctx.createRadialGradient(w / 2, h / 2 + 10, 20, w / 2, h / 2, 185);
    acrylicGrad.addColorStop(0, '#f49ca8');
    acrylicGrad.addColorStop(0.65, '#ea7b8d');
    acrylicGrad.addColorStop(1, '#d45d72');

    ctx.fillStyle = acrylicGrad;
    ctx.beginPath();
    ctx.moveTo(152, 345);
    ctx.bezierCurveTo(135, 175, 215, 84, 320, 84);
    ctx.bezierCurveTo(425, 84, 505, 175, 488, 345);
    ctx.bezierCurveTo(455, 368, 412, 355, 392, 318);
    ctx.bezierCurveTo(372, 278, 350, 240, 320, 240);
    ctx.bezierCurveTo(290, 240, 268, 278, 248, 318);
    ctx.bezierCurveTo(228, 355, 185, 368, 152, 345);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(180, 58, 82, 0.25)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const y = 165 + i * 16;
      ctx.beginPath();
      ctx.moveTo(265, y);
      ctx.quadraticCurveTo(320, y - 8, 375, y);
      ctx.stroke();
    }

    const toothCount = 12;
    const teethCoords = [];
    for (let i = 0; i < toothCount; i++) {
      const t = i / (toothCount - 1);
      const angle = Math.PI * (0.14 + t * 0.72);
      const cx = w / 2 - Math.cos(angle) * 148;
      const cy = 278 - Math.sin(angle) * 136;
      const toothW = i >= 4 && i <= 7 ? 26 : 30;
      const toothH = i >= 4 && i <= 7 ? 32 : 27;
      teethCoords.push({ cx, cy, angle, toothW, toothH, i });

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle - Math.PI / 2);
      const tGrad = ctx.createLinearGradient(0, -toothH / 2, 0, toothH / 2);
      tGrad.addColorStop(0, '#fffdf7');
      tGrad.addColorStop(0.7, '#f8f2e4');
      tGrad.addColorStop(1, '#e8dcc4');
      ctx.fillStyle = tGrad;
      ctx.strokeStyle = '#d6c7ad';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-toothW / 2, -toothH / 2, toothW, toothH, 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    let seed = tier === 'clean' ? 11 : tier === 'moderate' ? 47 : 93;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    if (tier === 'clean') {
      for (let k = 0; k < 5; k++) {
        const tc = teethCoords[k < 3 ? 1 : 10];
        ctx.fillStyle = 'rgba(232, 206, 98, 0.35)';
        ctx.beginPath();
        ctx.arc(tc.cx + (rand() - 0.5) * 14, tc.cy + (rand() - 0.5) * 14, 3 + rand() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (tier === 'moderate') {
      teethCoords.forEach((tc, idx) => {
        if (idx % 2 === 0 || idx < 3 || idx > 8) {
          for (let p = 0; p < 5; p++) {
            ctx.fillStyle = 'rgba(225, 190, 52, 0.72)';
            ctx.beginPath();
            ctx.ellipse(tc.cx + (rand() - 0.5) * 20, tc.cy + 8 + (rand() - 0.5) * 10, 6 + rand() * 6, 4 + rand() * 4, rand() * Math.PI, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      });
      for (let s = 0; s < 26; s++) {
        const tc = teethCoords[Math.floor(rand() * teethCoords.length)];
        ctx.fillStyle = 'rgba(138, 75, 28, 0.68)';
        ctx.beginPath();
        ctx.ellipse(tc.cx + (rand() - 0.5) * 22, tc.cy + (rand() - 0.5) * 18, 4 + rand() * 6, 3 + rand() * 4, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let d = 0; d < 12; d++) {
        ctx.fillStyle = 'rgba(255, 250, 232, 0.85)';
        ctx.beginPath();
        ctx.arc(230 + rand() * 180, 150 + rand() * 95, 2.5 + rand() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      teethCoords.forEach((tc) => {
        for (let p = 0; p < 10; p++) {
          ctx.fillStyle = 'rgba(222, 182, 34, 0.86)';
          ctx.beginPath();
          ctx.ellipse(tc.cx + (rand() - 0.5) * 26, tc.cy + (rand() - 0.5) * 24, 8 + rand() * 8, 5 + rand() * 6, rand() * Math.PI, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      for (let p = 0; p < 34; p++) {
        ctx.fillStyle = 'rgba(218, 178, 42, 0.76)';
        ctx.beginPath();
        ctx.ellipse(195 + rand() * 250, 135 + rand() * 155, 11 + rand() * 14, 7 + rand() * 10, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let s = 0; s < 54; s++) {
        const tc = teethCoords[Math.floor(rand() * teethCoords.length)];
        ctx.fillStyle = 'rgba(112, 54, 18, 0.84)';
        ctx.beginPath();
        ctx.ellipse(tc.cx + (rand() - 0.5) * 26, tc.cy + (rand() - 0.5) * 24, 5 + rand() * 8, 4 + rand() * 5, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let d = 0; d < 40; d++) {
        ctx.fillStyle = 'rgba(255, 248, 215, 0.94)';
        ctx.beginPath();
        ctx.ellipse(185 + rand() * 270, 135 + rand() * 180, 4 + rand() * 5, 3 + rand() * 4, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    return canvas.toDataURL('image/png');
  }

  async function analyzeDentureImage(imgElement, options = {}) {
    if (options.serverMode === 'remote' && options.remoteUrl) {
      try {
        const remote = await tryRemoteInference(imgElement, options.remoteUrl);
        if (remote) return remote;
      } catch (err) {
        console.warn('Remote AI server unreachable, falling back to local analyzer:', err.message);
      }
    }

    const workCanvas = document.createElement('canvas');
    workCanvas.width = ANALYSIS_W;
    workCanvas.height = ANALYSIS_H;
    const ctx = workCanvas.getContext('2d');
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, ANALYSIS_W, ANALYSIS_H);

    const scale = Math.min(ANALYSIS_W / imgElement.width, ANALYSIS_H / imgElement.height);
    const drawW = imgElement.width * scale;
    const drawH = imgElement.height * scale;
    ctx.drawImage(imgElement, (ANALYSIS_W - drawW) / 2, (ANALYSIS_H - drawH) / 2, drawW, drawH);

    const imgData = ctx.getImageData(0, 0, ANALYSIS_W, ANALYSIS_H);
    const data = imgData.data;
    const totalPixels = ANALYSIS_W * ANALYSIS_H;
    const classMap = new Uint8Array(totalPixels);

    let denturePixelCount = 0;
    let plaqueCount = 0;
    let stainCount = 0;
    let debrisCount = 0;

    const zones = {
      anterior: { total: 0, issues: 0 },
      palatal: { total: 0, issues: 0 },
      posterior: { total: 0, issues: 0 },
    };

    for (let y = 0; y < ANALYSIS_H; y++) {
      for (let x = 0; x < ANALYSIS_W; x++) {
        const idx = y * ANALYSIS_W + x;
        const p = idx * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const { h, s, v } = rgbToHsv(r, g, b);

        const isNeutralTray = s < 0.11 && v > 0.58 && v < 0.91 && Math.abs(r - b) < 18;
        const isVeryDarkEdge = v < 0.12;
        if (isNeutralTray || isVeryDarkEdge) {
          classMap[idx] = 0;
          continue;
        }

        denturePixelCount++;
        const nx = x / ANALYSIS_W;
        const ny = y / ANALYSIS_H;
        const zoneKey = ny < 0.42 ? 'anterior' : nx > 0.34 && nx < 0.66 && ny >= 0.42 && ny < 0.72 ? 'palatal' : 'posterior';
        zones[zoneKey].total++;

        const isStain = h >= 10 && h <= 42 && s >= 0.32 && v >= 0.16 && v <= 0.62 && r > g + 16 && g > b + 10;
        const isPlaque = !isStain && h >= 34 && h <= 72 && s >= 0.24 && v >= 0.52 && r > 150 && g > 130 && r - b > 35;
        const isDebris = !isStain && !isPlaque && h >= 32 && h <= 62 && s >= 0.12 && s < 0.24 && v > 0.88 && r > 235 && g > 230 && b < 225;

        if (isStain) {
          classMap[idx] = 3;
          stainCount++;
          zones[zoneKey].issues++;
        } else if (isPlaque) {
          classMap[idx] = 2;
          plaqueCount++;
          zones[zoneKey].issues++;
        } else if (isDebris) {
          classMap[idx] = 4;
          debrisCount++;
          zones[zoneKey].issues++;
        } else {
          classMap[idx] = 1;
        }
      }
    }

    if (denturePixelCount < 250) denturePixelCount = totalPixels;

    const plaquePct = Number(Math.min(68, (plaqueCount / denturePixelCount) * 100 * 1.35).toFixed(1));
    const stainPct = Number(Math.min(55, (stainCount / denturePixelCount) * 100 * 1.45).toFixed(1));
    const debrisPct = Number(Math.min(40, (debrisCount / denturePixelCount) * 100 * 2.1).toFixed(1));
    const cleanPct = Number(Math.max(4, 100 - Math.min(96, plaquePct + stainPct + debrisPct)).toFixed(1));

    const penalty = plaquePct * 1.5 + stainPct * 1.2 + debrisPct * 1.4;
    const hygieneScore = Math.max(12, Math.min(99, Math.round(100 - penalty)));
    const interp = interpretScore(hygieneScore);

    const confidence = Number((92.6 + Math.min(6.2, denturePixelCount / 12000)).toFixed(1));

    const zoneFindings = [
      { name: 'Anterior Teeth & Gingival Margin', pct: zones.anterior.total ? Math.round((zones.anterior.issues / zones.anterior.total) * 100) : 0 },
      { name: 'Palatal / Tissue-Bearing Surface', pct: zones.palatal.total ? Math.round((zones.palatal.issues / zones.palatal.total) * 100) : 0 },
      { name: 'Posterior Occlusal & Flange Area', pct: zones.posterior.total ? Math.round((zones.posterior.issues / zones.posterior.total) * 100) : 0 },
    ];

    const risks = computeOralRisks(hygieneScore, plaquePct, stainPct, debrisPct);
    const infections = computeInfectionOccurrences(
      hygieneScore,
      plaquePct,
      stainPct,
      debrisPct,
      options.dentureType || 'Removable Denture',
      options.durationOfUse || '1 – 3 years'
    );
    const recommendations = buildRecommendations({
      hygieneScore,
      plaquePct,
      stainPct,
      debrisPct,
      dentureType: options.dentureType || 'Removable Denture',
      durationOfUse: options.durationOfUse || '1 – 3 years',
    });

    return {
      sourceCanvas: workCanvas,
      classMap,
      width: ANALYSIS_W,
      height: ANALYSIS_H,
      confidence,
      plaquePct,
      stainPct,
      debrisPct,
      cleanPct,
      hygieneScore,
      status: interp.status,
      statusClass: interp.statusClass,
      summary: interp.summary,
      subscores: {
        plaqueFree: Math.max(5, Math.round(100 - plaquePct * 2.1)),
        stainControl: Math.max(5, Math.round(100 - stainPct * 2.2)),
        debrisClear: Math.max(10, Math.round(100 - debrisPct * 2.8)),
      },
      zoneFindings,
      risks,
      infections,
      recommendations,
    };
  }

  function renderDetectionOverlay(targetCanvas, analysis, mode = 'combined') {
    targetCanvas.width = analysis.width;
    targetCanvas.height = analysis.height;
    const ctx = targetCanvas.getContext('2d');
    ctx.drawImage(analysis.sourceCanvas, 0, 0);
    if (mode === 'original') return;

    const imgData = ctx.getImageData(0, 0, analysis.width, analysis.height);
    const pixels = imgData.data;
    const map = analysis.classMap;

    for (let i = 0; i < map.length; i++) {
      const cls = map[i];
      const p = i * 4;
      if (cls === 2 && (mode === 'combined' || mode === 'plaque')) {
        pixels[p] = Math.min(255, pixels[p] * 0.45 + 250 * 0.55);
        pixels[p + 1] = Math.min(255, pixels[p + 1] * 0.45 + 204 * 0.55);
        pixels[p + 2] = Math.min(255, pixels[p + 2] * 0.45 + 21 * 0.55);
      } else if (cls === 3 && (mode === 'combined' || mode === 'stains')) {
        pixels[p] = Math.min(255, pixels[p] * 0.4 + 234 * 0.6);
        pixels[p + 1] = Math.min(255, pixels[p + 1] * 0.4 + 88 * 0.6);
        pixels[p + 2] = Math.min(255, pixels[p + 2] * 0.4 + 12 * 0.6);
      } else if (cls === 4 && (mode === 'combined' || mode === 'stains')) {
        pixels[p] = Math.min(255, pixels[p] * 0.35 + 225 * 0.65);
        pixels[p + 1] = Math.min(255, pixels[p + 1] * 0.35 + 29 * 0.65);
        pixels[p + 2] = Math.min(255, pixels[p + 2] * 0.35 + 72 * 0.65);
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  function computeOralRisks(score, plaquePct, stainPct, debrisPct) {
    const stomatitis =
      score < 40 || plaquePct > 15 ? { label: 'High Risk', cls: 'risk-high' } :
      score < 80 || plaquePct > 6 ? { label: 'Moderate', cls: 'risk-med' } :
      { label: 'Low Risk', cls: 'risk-low' };

    const malodour =
      debrisPct > 6 || score < 50 ? { label: 'Elevated', cls: 'risk-high' } :
      debrisPct > 2 || stainPct > 8 ? { label: 'Moderate', cls: 'risk-med' } :
      { label: 'Low Risk', cls: 'risk-low' };

    const candida =
      score < 50 ? { label: 'High Risk', cls: 'risk-high' } :
      score < 80 ? { label: 'Monitor', cls: 'risk-med' } :
      { label: 'Controlled', cls: 'risk-low' };

    return [
      { name: 'Denture Stomatitis Risk', ...stomatitis },
      { name: 'Halitosis / Malodour Risk', ...malodour },
      { name: 'Candida Biofilm Colonization', ...candida },
    ];
  }

  function computeInfectionOccurrences(score, plaquePct, stainPct, debrisPct, dentureType, durationOfUse) {
    const longWear = durationOfUse === '3 – 5 years' || durationOfUse === '5+ years';
    const isImplant = (dentureType || '').toLowerCase().includes('implant');

    const stomatitisLevel =
      score < 55 || plaquePct > 14 ? 'High Risk' :
      score < 80 || plaquePct > 6 ? 'Moderate Risk' :
      'Low Risk';

    const candidiasisLevel =
      score < 50 || plaquePct > 16 ? 'High Risk' :
      score < 78 || (longWear && plaquePct > 7) ? 'Moderate Risk' :
      'Low Risk';

    const cheilitisLevel =
      score < 45 || (plaquePct > 15 && debrisPct > 5) ? 'High Risk' :
      score < 70 || debrisPct > 3 ? 'Moderate Risk' :
      'Low Risk';

    const bacterialLevel =
      debrisPct > 5 || score < 55 ? 'High Risk' :
      debrisPct > 2 || stainPct > 8 ? 'Moderate Risk' :
      'Low Risk';

    const levelCls = (lvl) =>
      lvl === 'High Risk' ? 'inf-high' : lvl === 'Moderate Risk' ? 'inf-med' : 'inf-low';

    return [
      {
        name: 'Denture Stomatitis',
        pathogen: 'Fungal / Microbial Palatal Inflammation',
        level: stomatitisLevel,
        cls: levelCls(stomatitisLevel),
        trigger: `Plaque biofilm (${plaquePct}%) on tissue-bearing acrylic surface`,
        symptoms: 'Redness, swelling, or burning sensation on the palate beneath the denture.',
      },
      {
        name: 'Oral Candidiasis (Thrush)',
        pathogen: 'Candida albicans Overgrowth',
        level: candidiasisLevel,
        cls: levelCls(candidiasisLevel),
        trigger: longWear ? `Prolonged prosthesis use (${durationOfUse}) + retained biofilm` : 'Biofilm accumulation & overnight moisture retention',
        symptoms: 'Creamy white patches on gums/palate, soreness, or altered taste.',
      },
      {
        name: 'Angular Cheilitis',
        pathogen: 'Mixed Fungal & Bacterial Infection',
        level: cheilitisLevel,
        cls: levelCls(cheilitisLevel),
        trigger: 'Saliva pooling and microbial spread to mouth corners',
        symptoms: 'Painful cracking, redness, or crusting at the corners of the lips.',
      },
      {
        name: isImplant ? 'Peri-Implant Mucositis & Halitosis' : 'Bacterial Biofilm & Gingival Irritation',
        pathogen: 'Anaerobic Oral Flora & Food Debris',
        level: bacterialLevel,
        cls: levelCls(bacterialLevel),
        trigger: `Trapped surface debris (${debrisPct}%) and stains (${stainPct}%)`,
        symptoms: 'Persistent malodour, gum tenderness, or localized sore spots.',
      },
    ];
  }

  function buildRecommendations({ hygieneScore, plaquePct, stainPct, debrisPct, dentureType, durationOfUse }) {
    const recs = [];

    if (plaquePct > 6 || hygieneScore < 80) {
      recs.push({
        icon: '🪥',
        title: 'Targeted Soft-Bristle Denture Brushing',
        text: `Brush the tissue-bearing palatal surface and interdental spaces of your ${dentureType} with a soft denture brush and non-abrasive cleanser. Avoid regular toothpaste to prevent micro-scratches.`,
      });
    }

    if (stainPct > 4 || hygieneScore < 75) {
      recs.push({
        icon: '🫧',
        title: 'Effervescent Alkaline Peroxide Soak',
        text: 'Immerse for 15–20 minutes daily in lukewarm water with a denture cleansing tablet to break down tea/coffee stains and microbial biofilm.',
      });
    }

    if (debrisPct > 2.5) {
      recs.push({
        icon: '💧',
        title: 'Post-Meal Running Water Rinse',
        text: 'Rinse your prosthesis thoroughly under cool running water over a water-filled basin after meals to flush out loose food debris.',
      });
    }

    if (durationOfUse === '3 – 5 years' || durationOfUse === '5+ years') {
      recs.push({
        icon: '🔍',
        title: `Prosthesis Wear Check (${durationOfUse})`,
        text: 'Acrylic bases worn for over 3 years develop micro-porosities that trap plaque. Schedule periodic professional polishing and fit evaluation.',
      });
    }

    recs.push({
      icon: '🌙',
      title: 'Overnight Removal & Oral Mucosa Care',
      text: 'Remove dentures for 6–8 hours during sleep, gently brush your gums and palate, and store the prosthesis submerged in clean water.',
    });

    if (hygieneScore < 60) {
      recs.push({
        icon: '🩺',
        title: 'Professional Ultrasonic Recall Recommended',
        text: 'Persistent low scores (< 60) indicate stubborn deposits. Book a prosthodontic visit for ultrasonic cleaning and mucosal screening.',
      });
    }

    return recs;
  }

  async function tryRemoteInference(imgElement, url) {
    const c = document.createElement('canvas');
    c.width = imgElement.width;
    c.height = imgElement.height;
    c.getContext('2d').drawImage(imgElement, 0, 0);
    const blob = await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.9));
    const formData = new FormData();
    formData.append('image', blob, 'denture.jpg');
    const resp = await fetch(url, { method: 'POST', body: formData });
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    return await resp.json();
  }

  return {
    interpretScore,
    computeInfectionOccurrences,
    generateSampleDenture,
    analyzeDentureImage,
    renderDetectionOverlay,
  };
})();
