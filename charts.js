/**
 * DentaGuard AI - Progress Tracking Charts
 * Renders:
 *  1. Daily Hygiene Scores
 *  2. Weekly Trends
 *  3. Monthly Improvement Graph
 */

window.DentaCharts = (function () {
  function fmtDate(iso) {
    const d = new Date(iso);
    return `${d.getDate()}/${d.getMonth() + 1}`;
  }

  function scoreColor(score) {
    if (score >= 80) return '#059669'; // Excellent
    if (score >= 60) return '#0284c7'; // Good
    if (score >= 40) return '#d97706'; // Fair
    return '#e11d48'; // Poor
  }

  function renderDailyScores(container, scans) {
    const recent = scans.slice(-10);
    if (!recent.length) {
      container.innerHTML = '<p style="font-size:0.8rem;color:#64748b;padding:24px;text-align:center;">No daily scans recorded yet.</p>';
      return;
    }

    const w = 460;
    const h = 185;
    const padL = 32;
    const padR = 14;
    const padT = 18;
    const padB = 28;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const colW = plotW / recent.length;
    const barW = Math.min(28, colW * 0.58);

    const grid = [0, 40, 60, 80, 100]
      .map((val) => {
        const y = padT + (1 - val / 100) * plotH;
        return `
          <line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#e2e8f0" stroke-width="1" />
          <text x="${padL - 5}" y="${y + 3}" text-anchor="end" font-size="9" fill="#64748b">${val}</text>
        `;
      })
      .join('');

    const bars = recent
      .map((s, i) => {
        const cx = padL + i * colW + colW / 2;
        const barH = (s.hygiene_score / 100) * plotH;
        const y = padT + plotH - barH;
        const col = scoreColor(s.hygiene_score);
        return `
          <rect x="${(cx - barW / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="4" fill="${col}" opacity="0.9">
            <title>${fmtDate(s.analyzed_at)}: ${s.hygiene_score}/100 (${s.status})</title>
          </rect>
          <text x="${cx.toFixed(1)}" y="${(y - 4).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="700" fill="#0f172a">${s.hygiene_score}</text>
          <text x="${cx.toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="9" fill="#64748b">${fmtDate(s.analyzed_at)}</text>
        `;
      })
      .join('');

    container.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Daily Hygiene Scores">${grid}${bars}</svg>`;
  }

  function renderWeeklyTrends(container, scans) {
    if (!scans.length) {
      container.innerHTML = '<p style="font-size:0.8rem;color:#64748b;padding:24px;text-align:center;">No weekly trend data yet.</p>';
      return;
    }

    // Group scans into 4 weekly buckets from oldest to latest (Week 1..Week 4)
    const now = Date.now();
    const weekBuckets = [
      { label: 'Wk -3', items: [] },
      { label: 'Wk -2', items: [] },
      { label: 'Wk -1', items: [] },
      { label: 'Current Wk', items: [] },
    ];

    scans.forEach((s) => {
      const daysDiff = Math.floor((now - new Date(s.analyzed_at).getTime()) / (24 * 60 * 60 * 1000));
      if (daysDiff <= 6) weekBuckets[3].items.push(s);
      else if (daysDiff <= 13) weekBuckets[2].items.push(s);
      else if (daysDiff <= 20) weekBuckets[1].items.push(s);
      else weekBuckets[0].items.push(s);
    });

    const activeWeeks = weekBuckets.filter((b) => b.items.length > 0);
    const weeks = activeWeeks.length ? activeWeeks : weekBuckets.slice(-1);

    const w = 460;
    const h = 185;
    const padL = 34;
    const padR = 16;
    const padT = 22;
    const padB = 28;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const colW = plotW / weeks.length;

    const barsAndLine = weeks.map((wk, i) => {
      const avgScore = wk.items.length
        ? Math.round(wk.items.reduce((a, b) => a + b.hygiene_score, 0) / wk.items.length)
        : 0;
      const avgPlaque = wk.items.length
        ? Number((wk.items.reduce((a, b) => a + b.plaquePct, 0) / wk.items.length).toFixed(1))
        : 0;

      const cx = padL + i * colW + colW / 2;
      const scoreH = (avgScore / 100) * plotH;
      const plaqueH = Math.min(plotH, (avgPlaque / 100) * plotH * 2);

      return { cx, avgScore, avgPlaque, scoreH, plaqueH, label: wk.label };
    });

    const grid = [0, 40, 60, 80, 100]
      .map((val) => {
        const y = padT + (1 - val / 100) * plotH;
        return `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#e2e8f0" stroke-width="1" />
                <text x="${padL - 6}" y="${y + 3}" text-anchor="end" font-size="9" fill="#64748b">${val}</text>`;
      })
      .join('');

    const svgBars = barsAndLine
      .map((b) => {
        const yS = padT + plotH - b.scoreH;
        const yP = padT + plotH - b.plaqueH;
        return `
          <rect x="${(b.cx - 20).toFixed(1)}" y="${yS.toFixed(1)}" width="18" height="${b.scoreH.toFixed(1)}" rx="4" fill="#0d9488">
            <title>${b.label} Avg Hygiene Score: ${b.avgScore}/100</title>
          </rect>
          <rect x="${(b.cx + 2).toFixed(1)}" y="${yP.toFixed(1)}" width="18" height="${b.plaqueH.toFixed(1)}" rx="4" fill="#eab308">
            <title>${b.label} Avg Plaque Area: ${b.avgPlaque}%</title>
          </rect>
          <text x="${(b.cx - 11).toFixed(1)}" y="${(yS - 4).toFixed(1)}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#0f766e">${b.avgScore}</text>
          <text x="${(b.cx + 11).toFixed(1)}" y="${(yP - 4).toFixed(1)}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#a16207">${b.avgPlaque}%</text>
          <text x="${b.cx.toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="9.5" fill="#475569">${b.label}</text>
        `;
      })
      .join('');

    container.innerHTML = `
      <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Weekly Trends">
        ${grid}
        ${svgBars}
        <rect x="${w - 155}" y="3" width="8" height="8" rx="2" fill="#0d9488" />
        <text x="${w - 143}" y="10" font-size="8.5" fill="#475569">Avg Score</text>
        <rect x="${w - 82}" y="3" width="8" height="8" rx="2" fill="#eab308" />
        <text x="${w - 70}" y="10" font-size="8.5" fill="#475569">Plaque %</text>
      </svg>`;
  }

  function renderMonthlyGraph(container, scans) {
    if (!scans.length) {
      container.innerHTML = '<p style="font-size:0.8rem;color:#64748b;padding:24px;text-align:center;">No monthly improvement data yet.</p>';
      return;
    }

    const cutoff = Date.now() - 31 * 24 * 60 * 60 * 1000;
    const monthly = scans.filter((s) => new Date(s.analyzed_at).getTime() >= cutoff);
    const records = monthly.length ? monthly : scans;

    const w = 780;
    const h = 215;
    const padL = 36;
    const padR = 18;
    const padT = 18;
    const padB = 28;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const points = records.map((rec, idx) => {
      const x = records.length === 1 ? padL + plotW / 2 : padL + (idx / (records.length - 1)) * plotW;
      const y = padT + (1 - rec.hygiene_score / 100) * plotH;
      return { x, y, rec };
    });

    const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

    const y80 = padT + (1 - 80 / 100) * plotH;
    const y60 = padT + (1 - 60 / 100) * plotH;
    const y40 = padT + (1 - 40 / 100) * plotH;

    const grid = [0, 20, 40, 60, 80, 100]
      .map((val) => {
        const y = padT + (1 - val / 100) * plotH;
        return `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#e2e8f0" stroke-width="1" />
                <text x="${padL - 7}" y="${y + 3}" text-anchor="end" font-size="10" fill="#64748b">${val}</text>`;
      })
      .join('');

    const dots = points
      .map((p, idx) => {
        const col = scoreColor(p.rec.hygiene_score);
        const showLabel = records.length <= 10 || idx === 0 || idx === records.length - 1 || idx % 2 === 0;
        return `
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="#fff" stroke="${col}" stroke-width="2.5">
            <title>${fmtDate(p.rec.analyzed_at)}: ${p.rec.hygiene_score}/100 (${p.rec.status})</title>
          </circle>
          ${showLabel ? `<text x="${p.x.toFixed(1)}" y="${h - 7}" text-anchor="middle" font-size="9.5" fill="#64748b">${fmtDate(p.rec.analyzed_at)}</text>` : ''}
        `;
      })
      .join('');

    container.innerHTML = `
      <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Monthly Improvement Graph">
        <defs>
          <linearGradient id="monthGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0d9488" stop-opacity="0.28" />
            <stop offset="100%" stop-color="#0d9488" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        ${grid}
        <line x1="${padL}" y1="${y80}" x2="${w - padR}" y2="${y80}" stroke="#059669" stroke-width="1" stroke-dasharray="4 3" />
        <text x="${w - padR}" y="${y80 - 3}" text-anchor="end" font-size="9" fill="#059669">Excellent (80+)</text>
        <line x1="${padL}" y1="${y60}" x2="${w - padR}" y2="${y60}" stroke="#0284c7" stroke-width="1" stroke-dasharray="4 3" />
        <text x="${w - padR}" y="${y60 - 3}" text-anchor="end" font-size="9" fill="#0284c7">Good (60+)</text>
        <line x1="${padL}" y1="${y40}" x2="${w - padR}" y2="${y40}" stroke="#d97706" stroke-width="1" stroke-dasharray="4 3" />
        <path d="${areaPath}" fill="url(#monthGrad)" />
        <path d="${linePath}" fill="none" stroke="#0d9488" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
        ${dots}
      </svg>`;
  }

  return {
    renderDailyScores,
    renderWeeklyTrends,
    renderMonthlyGraph,
  };
})();
