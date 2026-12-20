/**
 * PELACAK TOTAL JAM AKTIF BELAJAR & DETEKSI AUTO-KLIK — LMS MAN 1 MUSI BANYUASIN
 * Menghitung durasi aktif nyata siswa di web LMS (tab terlihat + interaksi manusia wajar),
 * mendeteksi auto-klik/bot tidak wajar, serta menandai kriteria nilai tinggi dengan durasi minim.
 */
(function () {
  const HEARTBEAT_SEC = 60;
  const IDLE_TIMEOUT_MS = 60000;
  const FREEZE_ON_AUTOCLICK_MS = 30000;

  const tracker = {
    running: false,
    opts: null,
    tickTimer: null,
    pendingValidSec: 0,
    pendingTotalSec: 0,
    pendingClicks: 0,
    pendingScrolls: 0,
    pendingKeydowns: 0,
    pendingSyntheticClicks: 0,
    pendingSameSpotClicks: 0,
    pendingRoboticBursts: 0,
    pendingAutoClickIncidents: 0,
    pendingFlags: new Set(),
    lastHumanAt: 0,
    freezeUntil: 0,
    sessionSent: false,
    lastClickTs: [],
    lastClickPos: null,
    sameSpotStreak: 0,
    recentClicks30s: [],
    recentScrollOrKeyAt: 0,
    lastMouseMovePos: null,
    flushing: false,
    lastWarnAt: 0,
    boundHandlers: null
  };

  function formatDuration(sec) {
    const s = Math.max(0, Math.round(Number(sec || 0)));
    if (s === 0) return '0m';
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const rem = s % 60;
    if (h > 0) return `${h}j ${m}m`;
    if (m > 0) return `${m}m ${rem}d`;
    return `${rem}d`;
  }

  function evaluateStudentActivity(student, actRec, progRows, omrScans) {
    const act = actRec || {};
    const validActiveSec = Number(act.validActiveSec || 0);
    const totalActiveSec = Number(act.totalActiveSec || validActiveSec || 0);
    const sessionCount = Number(act.sessionCount || 0);
    const syntheticClicks = Number(act.syntheticClicks || 0);
    const sameSpotClicks = Number(act.sameSpotClicks || 0);
    const roboticBursts = Number(act.roboticBursts || 0);
    const autoClickIncidents = Number(act.autoClickIncidents || 0);
    let autoClickFlags = [];
    if (Array.isArray(act.autoClickFlags)) autoClickFlags = act.autoClickFlags;
    else if (typeof act.autoClickFlagsJson === 'string' && act.autoClickFlagsJson) {
      try { autoClickFlags = JSON.parse(act.autoClickFlagsJson) || []; } catch (e) { autoClickFlags = []; }
    }

    const progs = Array.isArray(progRows) ? progRows : [];
    const scans = Array.isArray(omrScans) ? omrScans : [];
    const completedProgs = progs.filter((p) => p && (p.passed || (p.totalScore !== '' && p.totalScore !== null && Number(p.totalScore) > 0)));
    const completedMods = completedProgs.length;
    const modScores = completedProgs.map((p) => Number(p.totalScore || 0)).filter((n) => !isNaN(n) && n > 0);
    const omrScores = scans.map((s) => Number(s.totalScore || 0)).filter((n) => !isNaN(n) && n > 0);
    const allScores = modScores.concat(omrScores);
    const avgScore = allScores.length ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length) : null;
    const minutesPerMod = completedMods > 0 ? Math.round((validActiveSec / 60) / completedMods) : Math.round(validActiveSec / 60);

    const hasAutoClick = autoClickIncidents >= 2 || syntheticClicks >= 3 || sameSpotClicks >= 8 || roboticBursts >= 2;
    const hasHighScoreLowTime =
      avgScore !== null &&
      avgScore >= 80 &&
      completedMods >= 1 &&
      (validActiveSec < completedMods * 600 || (completedMods >= 2 && validActiveSec < 900));
    const hasLowTimeWatch = !hasHighScoreLowTime && completedMods >= 1 && (validActiveSec / 60) / completedMods < 15;

    const reasons = [];
    if (hasAutoClick) {
      reasons.push(`Terdeteksi ${autoClickIncidents} insiden auto-klik/bot (${[
        syntheticClicks ? `${syntheticClicks} klik sintetis` : '',
        sameSpotClicks ? `${sameSpotClicks} klik titik tetap` : '',
        roboticBursts ? `${roboticBursts} burst robotik` : ''
      ].filter(Boolean).join(', ') || 'pola tidak wajar'}).`);
    }
    if (hasHighScoreLowTime) {
      reasons.push(`Rata-rata nilai tinggi (${avgScore}) namun durasi aktif sangat minim (${formatDuration(validActiveSec)} untuk ${completedMods} modul • ~${minutesPerMod} mnt/modul).`);
    } else if (hasLowTimeWatch) {
      reasons.push(`Rata-rata durasi belajar singkat (~${minutesPerMod} mnt/modul) untuk ${completedMods} modul.`);
    }

    let statusKey = 'normal';
    let statusLabel = 'Belajar Wajar & Konsisten';
    let badgeClass = 'bg-emerald-100 text-emerald-900 border-emerald-300';
    let icon = '✅';

    if (hasAutoClick && hasHighScoreLowTime) {
      statusKey = 'autoclick';
      statusLabel = 'Auto-Klik + Nilai Tinggi Durasi Minim';
      badgeClass = 'bg-rose-100 text-rose-900 border-rose-300';
      icon = '🚨';
    } else if (hasAutoClick) {
      statusKey = 'autoclick';
      statusLabel = 'Terindikasi Auto-Klik / Bot';
      badgeClass = 'bg-rose-100 text-rose-900 border-rose-300';
      icon = '🤖';
    } else if (hasHighScoreLowTime) {
      statusKey = 'high_score_low_time';
      statusLabel = 'Nilai Tinggi, Durasi Sangat Minim';
      badgeClass = 'bg-amber-100 text-amber-950 border-amber-300';
      icon = '🚨';
    } else if (hasLowTimeWatch) {
      statusKey = 'low_time_watch';
      statusLabel = 'Durasi Singkat — Perlu Pantauan';
      badgeClass = 'bg-sky-100 text-sky-900 border-sky-300';
      icon = '⚡';
    } else if (validActiveSec === 0 && completedMods === 0) {
      statusKey = 'inactive';
      statusLabel = 'Belum Ada Aktivitas';
      badgeClass = 'bg-slate-100 text-slate-600 border-slate-300';
      icon = '⏸️';
    }

    return {
      siswaId: student ? student.id : (act.siswaId || ''),
      nama: student ? student.nama : (act.studentName || ''),
      kelas: student ? student.kelas : (act.kelas || ''),
      jenis: student ? student.jenis : '',
      validActiveSec,
      totalActiveSec,
      durationText: formatDuration(validActiveSec),
      sessionCount,
      completedMods,
      avgScore,
      minutesPerMod,
      autoClickIncidents,
      syntheticClicks,
      sameSpotClicks,
      roboticBursts,
      autoClickFlags,
      hasAutoClick,
      hasHighScoreLowTime,
      isAnomaly: hasAutoClick || hasHighScoreLowTime,
      statusKey,
      statusLabel,
      badgeClass,
      icon,
      reasons,
      lastActiveAt: act.lastActiveAt || ''
    };
  }

  function triggerAutoClickIncident(flagLabel, kind) {
    tracker.freezeUntil = Date.now() + FREEZE_ON_AUTOCLICK_MS;
    tracker.pendingAutoClickIncidents += 1;
    tracker.pendingFlags.add(flagLabel);
    if (kind === 'synthetic') tracker.pendingSyntheticClicks += 1;
    else if (kind === 'samespot') tracker.pendingSameSpotClicks += 1;
    else if (kind === 'robotic') tracker.pendingRoboticBursts += 1;

    const now = Date.now();
    if (now - tracker.lastWarnAt > 12000 && tracker.opts && typeof tracker.opts.onAutoClickWarn === 'function') {
      tracker.lastWarnAt = now;
      tracker.opts.onAutoClickWarn(flagLabel);
    }
    if (tracker.pendingAutoClickIncidents >= 2) {
      flushNow();
    }
  }

  function handleInteractionClick(e) {
    if (!tracker.running) return;
    const now = Date.now();
    tracker.pendingClicks += 1;

    // 1. Deteksi klik sintetis (!e.isTrusted)
    if (e && e.isTrusted === false) {
      triggerAutoClickIncident('Klik Sintetis / Skrip Bot', 'synthetic');
      return;
    }

    tracker.lastHumanAt = now;

    // 2. Deteksi klik berulang di koordinat piksel sama persis tanpa gerak mouse
    const cx = Math.round(e.clientX || 0);
    const cy = Math.round(e.clientY || 0);
    if (tracker.lastClickPos && Math.abs(cx - tracker.lastClickPos.x) <= 1 && Math.abs(cy - tracker.lastClickPos.y) <= 1) {
      const moved = tracker.lastMouseMovePos && (Math.abs(cx - tracker.lastMouseMovePos.x) > 3 || Math.abs(cy - tracker.lastMouseMovePos.y) > 3);
      if (!moved) {
        tracker.sameSpotStreak += 1;
        if (tracker.sameSpotStreak >= 6) {
          tracker.sameSpotStreak = 0;
          triggerAutoClickIncident('Auto-Klik Titik Tetap', 'samespot');
        }
      } else {
        tracker.sameSpotStreak = 1;
      }
    } else {
      tracker.sameSpotStreak = 1;
    }
    tracker.lastClickPos = { x: cx, y: cy };

    // 3. Deteksi pola interval klik robotik/metronomik atau kecepatan > 6 klik/detik
    tracker.lastClickTs.push(now);
    if (tracker.lastClickTs.length > 8) tracker.lastClickTs.shift();
    if (tracker.lastClickTs.length >= 6) {
      const span = tracker.lastClickTs[tracker.lastClickTs.length - 1] - tracker.lastClickTs[0];
      if (span > 0 && span < 1000 && tracker.lastClickTs.length >= 6) {
        tracker.lastClickTs = [];
        triggerAutoClickIncident('Pola Klik Robotik / Terlalu Cepat', 'robotic');
      } else {
        const gaps = [];
        for (let i = 1; i < tracker.lastClickTs.length; i++) {
          gaps.push(tracker.lastClickTs[i] - tracker.lastClickTs[i - 1]);
        }
        const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
        if (mean >= 100 && mean <= 15000) {
          const variance = gaps.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / gaps.length;
          const std = Math.sqrt(variance);
          if (std < 45) {
            tracker.lastClickTs = [];
            triggerAutoClickIncident('Pola Klik Robotik / Interval Tetap', 'robotic');
          }
        }
      }
    }

    // 4. Deteksi spam klik >= 20 kali dalam 30 detik tanpa scroll/ketikan
    tracker.recentClicks30s = tracker.recentClicks30s.filter((t) => now - t <= 30000);
    tracker.recentClicks30s.push(now);
    if (tracker.recentClicks30s.length >= 20 && now - tracker.recentScrollOrKeyAt > 30000) {
      tracker.recentClicks30s = [];
      triggerAutoClickIncident('Spam Klik Tanpa Aktivitas Belajar', 'robotic');
    }
  }

  async function flushNow() {
    if (!tracker.running || tracker.flushing || !window.LmsApi) return;
    const u = tracker.opts && tracker.opts.getUser ? tracker.opts.getUser() : null;
    if (!u || u.role !== 'siswa') return;
    const hasDelta = tracker.pendingValidSec >= 5 || tracker.pendingTotalSec >= 5 || tracker.pendingAutoClickIncidents > 0 || !tracker.sessionSent;
    if (!hasDelta) return;

    const payload = {
      deltaValidSec: tracker.pendingValidSec,
      deltaTotalSec: tracker.pendingTotalSec,
      newSession: !tracker.sessionSent,
      tab: (tracker.opts && tracker.opts.getTab ? tracker.opts.getTab() : 'dashboard') || 'dashboard',
      clicks: tracker.pendingClicks,
      scrolls: tracker.pendingScrolls,
      keydowns: tracker.pendingKeydowns,
      syntheticClicks: tracker.pendingSyntheticClicks,
      sameSpotClicks: tracker.pendingSameSpotClicks,
      roboticBursts: tracker.pendingRoboticBursts,
      autoClickIncidents: tracker.pendingAutoClickIncidents,
      flags: Array.from(tracker.pendingFlags)
    };

    tracker.pendingValidSec = 0;
    tracker.pendingTotalSec = 0;
    tracker.pendingClicks = 0;
    tracker.pendingScrolls = 0;
    tracker.pendingKeydowns = 0;
    tracker.pendingSyntheticClicks = 0;
    tracker.pendingSameSpotClicks = 0;
    tracker.pendingRoboticBursts = 0;
    tracker.pendingAutoClickIncidents = 0;
    tracker.pendingFlags.clear();
    tracker.sessionSent = true;

    tracker.flushing = true;
    try {
      const res = await window.LmsApi.callApi('activity_ping', payload);
      if (res && res.ok && res.activity && tracker.opts && typeof tracker.opts.onSynced === 'function') {
        tracker.opts.onSynced(res.activity);
      }
    } catch (e) {
      // Abaikan kegagalan jaringan sementara pada heartbeat
    } finally {
      tracker.flushing = false;
    }
  }

  function start(opts) {
    stop();
    tracker.opts = opts || {};
    tracker.running = true;
    tracker.lastHumanAt = Date.now();
    tracker.recentScrollOrKeyAt = Date.now();
    tracker.sessionSent = false;

    const onClick = (e) => handleInteractionClick(e);
    const onMove = (e) => {
      if (e && e.isTrusted) {
        tracker.lastHumanAt = Date.now();
        tracker.lastMouseMovePos = { x: Math.round(e.clientX || 0), y: Math.round(e.clientY || 0) };
      }
    };
    const onScroll = (e) => {
      if (e && e.isTrusted !== false) {
        tracker.lastHumanAt = Date.now();
        tracker.recentScrollOrKeyAt = Date.now();
        tracker.pendingScrolls += 1;
      }
    };
    const onKey = (e) => {
      if (e && e.isTrusted === false) {
        triggerAutoClickIncident('Input Keyboard Sintetis', 'synthetic');
        return;
      }
      tracker.lastHumanAt = Date.now();
      tracker.recentScrollOrKeyAt = Date.now();
      tracker.pendingKeydowns += 1;
    };
    const onVis = () => {
      if (document.visibilityState === 'hidden') flushNow();
      else tracker.lastHumanAt = Date.now();
    };
    const onUnload = () => flushNow();

    document.addEventListener('click', onClick, true);
    document.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('beforeunload', onUnload);

    tracker.boundHandlers = { onClick, onMove, onScroll, onKey, onVis, onUnload };

    tracker.tickTimer = setInterval(() => {
      if (!tracker.running) return;
      const now = Date.now();
      if (document.visibilityState === 'visible') {
        tracker.pendingTotalSec += 1;
        const isHumanActive = now - tracker.lastHumanAt <= IDLE_TIMEOUT_MS;
        const notFrozen = now >= tracker.freezeUntil;
        if (isHumanActive && notFrozen) {
          tracker.pendingValidSec += 1;
          const clockEl = document.getElementById('stuLiveActiveClock');
          if (clockEl && clockEl.dataset.baseSec !== undefined) {
            const base = Number(clockEl.dataset.baseSec || 0);
            clockEl.textContent = formatDuration(base + tracker.pendingValidSec);
          }
        }
      }
      if (tracker.pendingTotalSec >= HEARTBEAT_SEC) {
        flushNow();
      }
    }, 1000);
  }

  function stop() {
    if (tracker.running) flushNow();
    tracker.running = false;
    if (tracker.tickTimer) {
      clearInterval(tracker.tickTimer);
      tracker.tickTimer = null;
    }
    if (tracker.boundHandlers) {
      const h = tracker.boundHandlers;
      document.removeEventListener('click', h.onClick, true);
      document.removeEventListener('mousemove', h.onMove);
      window.removeEventListener('scroll', h.onScroll);
      document.removeEventListener('keydown', h.onKey, true);
      document.removeEventListener('visibilitychange', h.onVis);
      window.removeEventListener('beforeunload', h.onUnload);
      tracker.boundHandlers = null;
    }
  }

  function exportActivityExcel(evaluatedRows, filterLabel) {
    if (!window.XLSX) return false;
    const rows = [
      ['LAPORAN TOTAL JAM AKTIF BELAJAR & DETEKSI ANOMALI LMS — MAN 1 MUSI BANYUASIN'],
      [`Filter: ${filterLabel || 'Semua Kelas'} | Dicetak: ${new Date().toLocaleString('id-ID')}`],
      [],
      ['No', 'ID Siswa', 'Nama Siswa', 'Kelas', 'Durasi Aktif Valid', 'Menit Valid', 'Jumlah Sesi', 'Modul Tuntas', 'Rata-rata Nilai', 'Menit/Modul', 'Insiden Auto-Klik', 'Status Kewajaran', 'Keterangan / Bukti']
    ];
    (evaluatedRows || []).forEach((r, idx) => {
      rows.push([
        idx + 1,
        r.siswaId,
        r.nama,
        r.kelas,
        r.durationText,
        Math.round(r.validActiveSec / 60),
        r.sessionCount,
        r.completedMods,
        r.avgScore !== null ? r.avgScore : '-',
        r.minutesPerMod,
        r.autoClickIncidents,
        r.statusLabel,
        r.reasons.join(' | ') || 'Normal'
      ]);
    });
    const wb = window.XLSX.utils.book_new();
    const ws = window.XLSX.utils.aoa_to_sheet(rows);
    window.XLSX.utils.book_append_sheet(wb, ws, 'Jam_Aktif_Siswa');
    window.XLSX.writeFile(wb, `Laporan_Jam_Aktif_LMS_${String(filterLabel || 'Semua').replace(/[^a-zA-Z0-9_-]/g, '_')}.xlsx`);
    return true;
  }

  window.LmsActivity = {
    formatDuration,
    evaluateStudentActivity,
    start,
    stop,
    flushNow,
    exportActivityExcel
  };
})();
