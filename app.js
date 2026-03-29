// NFL Simulation Game - Main Application Logic

// ─── App State ───────────────────────────────────────────────────────────────
const state = {
  screen: "team-select",      // team-select | game | season | standings | schedule
  playerTeam: null,
  season: null,
  gameEngine: null,
  currentWeek: 1,
  autoSimDelay: 800,          // ms between auto-sim drives
  autoSimTimer: null,
};

// ─── DOM helpers ─────────────────────────────────────────────────────────────
const $ = id => document.getElementById(id);
const showScreen = name => {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
  const screen = $(`screen-${name}`);
  if (screen) screen.classList.add("active");
  const nav = $(`nav-${name}`);
  if (nav) nav.classList.add("active");
  state.screen = name;
};

// ─── TEAM SELECTION ──────────────────────────────────────────────────────────
function initTeamSelect() {
  const container = $("team-select-body");
  container.innerHTML = "";

  const conferences = ["AFC", "NFC"];
  for (const conf of conferences) {
    const confDiv = document.createElement("div");
    confDiv.className = "conference-section";

    const confTitle = document.createElement("div");
    confTitle.className = "conference-title";
    confTitle.textContent = conf;
    confDiv.appendChild(confTitle);

    const divisions = ["East", "North", "South", "West"];
    for (const div of divisions) {
      const teams = NFL_TEAMS.filter(t => t.conference === conf && t.division === div);
      const divRow = document.createElement("div");
      divRow.className = "division-row";

      const divName = document.createElement("div");
      divName.className = "division-name";
      divName.textContent = `${div} Division`;
      divRow.appendChild(divName);

      const grid = document.createElement("div");
      grid.className = "teams-grid";

      for (const team of teams) {
        const card = document.createElement("div");
        card.className = "team-card";
        card.dataset.teamId = team.id;

        const ratingColor = team.rating >= 90 ? "#22c55e"
          : team.rating >= 84 ? "#f59e0b"
          : team.rating >= 78 ? "#94a3b8"
          : "#ef4444";

        card.innerHTML = `
          <div class="team-helmet" style="background: ${team.color}; border: 3px solid ${team.secondary}">
            ${team.abbr}
          </div>
          <div class="team-card-name">${team.name}</div>
          <div class="team-card-rating">OVR <span style="color:${ratingColor}">${team.rating}</span></div>
        `;

        card.addEventListener("click", () => {
          document.querySelectorAll(".team-card").forEach(c => c.classList.remove("selected"));
          card.classList.add("selected");
          state.playerTeam = team;
          $("start-season-btn").disabled = false;
        });

        grid.appendChild(card);
      }

      divRow.appendChild(grid);
      confDiv.appendChild(divRow);
    }

    container.appendChild(confDiv);
  }
}

$("start-season-btn").addEventListener("click", () => {
  if (!state.playerTeam) return;
  startSeason();
});

function startSeason() {
  state.season = new SeasonEngine();
  state.season.playerTeam = state.playerTeam.id;
  state.currentWeek = 1;
  showScreen("schedule");
  renderSchedule();
}

// ─── SCHEDULE SCREEN ─────────────────────────────────────────────────────────
function renderSchedule() {
  const season = state.season;
  $("schedule-week-label").textContent = `Week ${season.week <= 18 ? season.week : 18}`;
  $("schedule-week-prev").disabled = true; // always show current week for now

  const games = season.getWeekSchedule();
  const container = $("schedule-games-container");
  container.innerHTML = "";

  const isSeasonOver = season.isSeasonOver();
  $("sim-week-btn").classList.toggle("hidden", isSeasonOver);
  $("playoffs-btn").classList.toggle("hidden", !isSeasonOver);

  for (const game of games) {
    const homeTeam = NFL_TEAMS.find(t => t.id === game.home);
    const awayTeam = NFL_TEAMS.find(t => t.id === game.away);
    const isPlayerGame = game.home === state.playerTeam.id || game.away === state.playerTeam.id;

    const card = document.createElement("div");
    card.className = `schedule-game-card${isPlayerGame ? " player-game" : ""}`;

    if (game.played && game.result) {
      const hs = game.result.home.score;
      const as = game.result.away.score;
      card.innerHTML = `
        <div class="schedule-game-matchup">
          <div class="schedule-team">
            <div class="schedule-team-badge" style="background:${homeTeam.color};border:2px solid ${homeTeam.secondary}">${homeTeam.abbr}</div>
            <div class="schedule-team-name">${homeTeam.name}</div>
          </div>
          <div class="schedule-vs">${hs} – ${as}</div>
          <div class="schedule-team">
            <div class="schedule-team-badge" style="background:${awayTeam.color};border:2px solid ${awayTeam.secondary}">${awayTeam.abbr}</div>
            <div class="schedule-team-name">${awayTeam.name}</div>
          </div>
        </div>
        ${game.result.overtime ? '<div class="schedule-result">OT</div>' : ""}
      `;
    } else {
      card.innerHTML = `
        <div class="schedule-game-matchup">
          <div class="schedule-team">
            <div class="schedule-team-badge" style="background:${homeTeam.color};border:2px solid ${homeTeam.secondary}">${homeTeam.abbr}</div>
            <div class="schedule-team-name">${homeTeam.name}</div>
          </div>
          <div class="schedule-vs">vs</div>
          <div class="schedule-team">
            <div class="schedule-team-badge" style="background:${awayTeam.color};border:2px solid ${awayTeam.secondary}">${awayTeam.abbr}</div>
            <div class="schedule-team-name">${awayTeam.name}</div>
          </div>
        </div>
        ${isPlayerGame ? '<div class="schedule-result" style="color:#22c55e">▶ Play this game</div>' : ""}
      `;

      if (isPlayerGame) {
        card.addEventListener("click", () => startPlayerGame(game));
      }
    }

    container.appendChild(card);
  }
}

$("sim-week-btn").addEventListener("click", () => {
  const season = state.season;
  const playerGame = season.getWeekSchedule().find(
    g => !g.played && (g.home === state.playerTeam.id || g.away === state.playerTeam.id)
  );

  if (playerGame) {
    // Auto-sim the player's game
    startPlayerGame(playerGame, true);
    return;
  }

  season.simulateWeek();
  renderSchedule();
  renderStandings();
});

$("nav-standings").addEventListener("click", () => {
  if (!state.season) return;
  showScreen("standings");
  renderStandings();
});

$("nav-schedule").addEventListener("click", () => {
  if (!state.season) return;
  showScreen("schedule");
  renderSchedule();
});

$("playoffs-btn").addEventListener("click", startPlayoffs);

// ─── GAME SCREEN ─────────────────────────────────────────────────────────────
function startPlayerGame(game, autoPlay = false) {
  const homeTeam = state.season.teams.find(t => t.id === game.home);
  const awayTeam = state.season.teams.find(t => t.id === game.away);

  state.gameEngine = new GameEngine(homeTeam, awayTeam);
  showScreen("game");
  renderGameScreen();
  $("play-log-body").innerHTML = "";

  if (autoPlay) {
    autoSimGame();
  }
}

function renderGameScreen() {
  const eng = state.gameEngine;
  const playerIsHome = state.playerTeam.id === eng.home.id;

  $("home-team-name").textContent = eng.home.name;
  $("home-team-city").textContent = eng.home.city;
  $("away-team-name").textContent = eng.away.name;
  $("away-team-city").textContent = eng.away.city;
  $("home-score").textContent = eng.home.score;
  $("away-score").textContent = eng.away.score;
  $("score-quarter").textContent = eng.quarter > 4 ? "OT" : `Q${eng.quarter}`;
  $("score-clock").textContent = eng.formatClock();
  $("score-possession").textContent = `${eng.offense.abbr} Ball`;
  $("score-down-dist").textContent = `${ordinal(eng.down)} & ${eng.yardsToGo} at ${eng.possession === "home" ? "OPP" : "OWN"} ${Math.min(eng.ballOn, 100 - eng.ballOn)}`;

  // Field position
  const ballPct = eng.possession === "home"
    ? (eng.ballOn / 100) * 80 + 10 // 10–90% (accounting for endzones)
    : (1 - eng.ballOn / 100) * 80 + 10;
  $("ball-marker").style.left = `${ballPct}%`;
  $("field-endzone-home").textContent = eng.home.abbr;
  $("field-endzone-away").textContent = eng.away.abbr;

  updateStats();
  updateGameButtons();
}

function updateGameButtons() {
  const eng = state.gameEngine;
  const btns = $("game-action-buttons");

  if (eng.isOver) {
    btns.innerHTML = "";
    const continueBtn = document.createElement("button");
    continueBtn.className = "btn btn-primary";
    continueBtn.textContent = "Continue Season →";
    continueBtn.addEventListener("click", finishPlayerGame);
    btns.appendChild(continueBtn);

    // Game over banner
    showGameOverBanner();
    return;
  }

  const isPlayerPossession =
    (eng.possession === "home" && state.playerTeam.id === eng.home.id) ||
    (eng.possession === "away" && state.playerTeam.id === eng.away.id);

  btns.innerHTML = "";

  const simDriveBtn = createBtn("▶ Sim Drive", "btn-primary", simulateDrive);
  const simQuarterBtn = createBtn("⏩ Sim Quarter", "btn-secondary", simulateQuarter);
  const simGameBtn = createBtn("⏭ Sim Game", "btn-warning", autoSimGame);

  btns.append(simDriveBtn, simQuarterBtn, simGameBtn);
}

function createBtn(text, cls, handler) {
  const btn = document.createElement("button");
  btn.className = `btn ${cls}`;
  btn.textContent = text;
  btn.addEventListener("click", handler);
  return btn;
}

function simulateDrive() {
  const eng = state.gameEngine;
  if (eng.isOver) return;

  const plays = eng.simulateDrive();
  for (const play of plays) {
    appendPlayToLog(play);
  }

  renderGameScreen();
  scrollPlayLogToBottom();
}

function simulateQuarter() {
  const eng = state.gameEngine;
  if (eng.isOver) return;
  const targetQ = eng.quarter;
  while (!eng.isOver && eng.quarter === targetQ) {
    const plays = eng.simulateDrive();
    for (const play of plays) appendPlayToLog(play);
  }
  renderGameScreen();
  scrollPlayLogToBottom();
}

function autoSimGame() {
  const eng = state.gameEngine;
  if (eng.isOver) return;

  // Sim entire game at once for speed
  while (!eng.isOver) {
    const plays = eng.simulateDrive();
    for (const play of plays) appendPlayToLog(play);
  }
  renderGameScreen();
  scrollPlayLogToBottom();
}

function appendPlayToLog(play) {
  const body = $("play-log-body");
  const entry = document.createElement("div");

  let cls = "play-entry";
  if (play.touchdown) cls += " touchdown";
  else if (play.turnover) cls += " turnover";
  else if (play.type === "fg_good" || (play.type === "field_goal" && play.made)) cls += " fg-good";
  else if (play.type === "pass_complete" && play.yards >= 10) cls += " first-down";

  const qLabel = play.quarter > 4 ? "OT" : `Q${play.quarter}`;
  entry.className = cls;
  entry.innerHTML = `
    <div class="play-meta">${qLabel} ${play.clock || ""}</div>
    <div class="play-desc">${play.description || ""}</div>
  `;
  body.appendChild(entry);
}

function scrollPlayLogToBottom() {
  const body = $("play-log-body");
  body.scrollTop = body.scrollHeight;
}

function updateStats() {
  const eng = state.gameEngine;
  const h = eng.home;
  const a = eng.away;

  const hQB = h.roster.QB[0];
  const aQB = a.roster.QB[0];
  const hRB = h.roster.RB[0];
  const aRB = a.roster.RB[0];

  // Team stats
  const hPassYds = hQB.stats.passYds;
  const aPassYds = aQB.stats.passYds;
  const hRushYds = eng.home.roster.RB.reduce((s, p) => s + p.stats.rushYds, 0);
  const aRushYds = eng.away.roster.RB.reduce((s, p) => s + p.stats.rushYds, 0);

  $("stats-body").innerHTML = `
    <div class="stat-compare">
      <div class="left">${hPassYds}</div>
      <div class="label">Pass Yds</div>
      <div class="right">${aPassYds}</div>
    </div>
    <div class="stat-compare">
      <div class="left">${hRushYds}</div>
      <div class="label">Rush Yds</div>
      <div class="right">${aRushYds}</div>
    </div>
    <div class="stat-compare">
      <div class="left">${hQB.stats.passTD}</div>
      <div class="label">Pass TD</div>
      <div class="right">${aQB.stats.passTD}</div>
    </div>
    <div class="stat-compare">
      <div class="left">${hQB.stats.passInt}</div>
      <div class="label">INT</div>
      <div class="right">${aQB.stats.passInt}</div>
    </div>
  `;

  // Stat labels header
  $("stats-team-labels").innerHTML = `
    <span style="color:${h.color === '#000000' ? '#A5ACAF' : h.color}">${h.abbr}</span>
    <span style="color:var(--text-muted)">vs</span>
    <span style="color:${a.color === '#000000' ? '#A5ACAF' : a.color}">${a.abbr}</span>
  `;

  // Key players
  $("player-stats-body").innerHTML = `
    <div class="stat-row"><span class="stat-label">${hQB.name}</span><span class="stat-value">${hQB.stats.passYds} yds, ${hQB.stats.passTD} TD</span></div>
    <div class="stat-row"><span class="stat-label">${hRB.name}</span><span class="stat-value">${hRB.stats.rushYds} rush yds</span></div>
    <div class="stat-row" style="opacity:0.4;font-size:0.7rem;padding:4px 0"><span class="stat-label" style="text-transform:uppercase;letter-spacing:1px">${a.abbr}</span></div>
    <div class="stat-row"><span class="stat-label">${aQB.name}</span><span class="stat-value">${aQB.stats.passYds} yds, ${aQB.stats.passTD} TD</span></div>
    <div class="stat-row"><span class="stat-label">${aRB.name}</span><span class="stat-value">${aRB.stats.rushYds} rush yds</span></div>
  `;
}

function showGameOverBanner() {
  const eng = state.gameEngine;
  const banner = $("game-over-banner");
  banner.classList.remove("hidden");

  const playerScore = state.playerTeam.id === eng.home.id ? eng.home.score : eng.away.score;
  const oppScore = state.playerTeam.id === eng.home.id ? eng.away.score : eng.home.score;

  if (playerScore > oppScore) {
    banner.className = "game-over-banner win";
    banner.textContent = `🏆 Victory! ${playerScore} – ${oppScore}`;
  } else if (oppScore > playerScore) {
    banner.className = "game-over-banner loss";
    banner.textContent = `Defeat. ${playerScore} – ${oppScore}`;
  } else {
    banner.className = "game-over-banner tie";
    banner.textContent = `Tie Game. ${playerScore} – ${playerScore}`;
  }
}

function finishPlayerGame() {
  const eng = state.gameEngine;
  const result = eng.getResult();

  // Update the game in the season schedule
  const weekGames = state.season.getWeekSchedule();
  const playerGame = weekGames.find(
    g => g.home === eng.home.id || g.away === eng.away.id
  );

  if (playerGame && !playerGame.played) {
    playerGame.played = true;
    playerGame.result = result;

    // Update standings for player game
    const home = state.season.getTeam(eng.home.id);
    const away = state.season.getTeam(eng.away.id);
    const hs = result.home.score;
    const as = result.away.score;
    home.pointsFor += hs;
    home.pointsAgainst += as;
    away.pointsFor += as;
    away.pointsAgainst += hs;

    if (hs > as) { home.wins++; away.losses++; }
    else if (as > hs) { away.wins++; home.losses++; }
    else { home.ties++; away.ties++; }

    // Simulate remaining games in the week
    state.season.simulateWeek();
  } else {
    state.season.simulateWeek();
  }

  $("game-over-banner").classList.add("hidden");
  showScreen("schedule");
  renderSchedule();
  renderStandings();
}

// ─── STANDINGS ───────────────────────────────────────────────────────────────
function renderStandings() {
  if (!state.season) return;
  const standings = state.season.getStandings();
  const container = $("standings-body");
  container.innerHTML = "";

  const grid = document.createElement("div");
  grid.className = "standings-grid";

  for (const conf of ["AFC", "NFC"]) {
    const confEl = document.createElement("div");
    confEl.className = "standings-conf";

    const confTitle = document.createElement("div");
    confTitle.className = "standings-conf-title";
    confTitle.textContent = conf;
    confEl.appendChild(confTitle);

    for (const div of ["East", "North", "South", "West"]) {
      const divEl = document.createElement("div");
      divEl.className = "standings-division";

      divEl.innerHTML = `<div class="standings-div-title">${div}</div>`;

      const table = document.createElement("table");
      table.className = "standings-table";
      table.innerHTML = `<thead><tr><th>Team</th><th>W</th><th>L</th><th>T</th><th>PCT</th><th>PF</th><th>PA</th></tr></thead>`;

      const tbody = document.createElement("tbody");
      for (const team of standings[conf][div]) {
        const total = team.wins + team.losses + team.ties || 1;
        const pct = (team.wins / total).toFixed(3);
        const isPlayer = team.id === state.playerTeam?.id;
        const tr = document.createElement("tr");
        if (isPlayer) tr.className = "player-row";
        tr.innerHTML = `
          <td>
            <span class="team-indicator" style="background:${team.color === '#000000' ? '#A5ACAF' : team.color}"></span>
            ${team.abbr}
          </td>
          <td>${team.wins}</td>
          <td>${team.losses}</td>
          <td>${team.ties}</td>
          <td>${pct}</td>
          <td>${team.pointsFor}</td>
          <td>${team.pointsAgainst}</td>
        `;
        tbody.appendChild(tr);
      }
      table.appendChild(tbody);
      divEl.appendChild(table);
      confEl.appendChild(divEl);
    }

    grid.appendChild(confEl);
  }

  container.appendChild(grid);
}

// ─── PLAYOFFS ────────────────────────────────────────────────────────────────
function startPlayoffs() {
  const playoffTeams = state.season.getPlayoffTeams();
  showPlayoffBracket(playoffTeams);
}

function showPlayoffBracket(teams) {
  const modal = $("modal-overlay");
  modal.classList.remove("hidden");
  $("modal-title").textContent = "NFL Playoffs";

  const body = $("modal-body");

  const rounds = [
    { name: "Wild Card", afc: shuffleArray(teams.AFC), nfc: shuffleArray(teams.NFC) },
  ];

  body.innerHTML = `
    <p style="color:var(--text-secondary);margin-bottom:20px;">The top 7 teams from each conference have qualified for the playoffs!</p>
    <h3 style="margin-bottom:12px;color:var(--accent)">AFC Playoff Seeds</h3>
    ${teams.AFC.map((t, i) => `
      <div class="stat-row">
        <span class="stat-label">#${i+1} ${t.city} ${t.name.split(" ").pop()}</span>
        <span class="stat-value">${t.wins}-${t.losses}${t.ties ? `-${t.ties}` : ""}</span>
      </div>
    `).join("")}
    <h3 style="margin:16px 0 12px;color:var(--accent)">NFC Playoff Seeds</h3>
    ${teams.NFC.map((t, i) => `
      <div class="stat-row">
        <span class="stat-label">#${i+1} ${t.city} ${t.name.split(" ").pop()}</span>
        <span class="stat-value">${t.wins}-${t.losses}${t.ties ? `-${t.ties}` : ""}</span>
      </div>
    `).join("")}
    <div style="margin-top:24px">
      <button class="btn btn-primary" id="run-playoffs-btn">▶ Simulate Playoffs</button>
    </div>
  `;

  $("run-playoffs-btn").addEventListener("click", () => runPlayoffs(teams));
}

function runPlayoffs(seeds) {
  const results = [];

  function simRound(teams, roundName) {
    const roundResults = [];
    // #1 seed gets bye, others play
    const byes = [teams[0]]; // top seed bye
    const contestants = teams.slice(1);
    // Match #2 vs #7, #3 vs #6, #4 vs #5
    const matchups = [
      [contestants[0], contestants[5]],
      [contestants[1], contestants[4]],
      [contestants[2], contestants[3]],
    ];
    const winners = [...byes];
    for (const [t1, t2] of matchups) {
      if (!t1 || !t2) continue;
      const eng = new GameEngine(t1, t2);
      const result = eng.simulateFull();
      winners.push(result.winner || t1);
      roundResults.push({ t1, t2, result });
    }
    return { winners, games: roundResults };
  }

  // Wild Card
  const afcWC = simRound(seeds.AFC, "Wild Card");
  const nfcWC = simRound(seeds.NFC, "Wild Card");
  // Divisional
  const afcDiv = simRound(afcWC.winners, "Divisional");
  const nfcDiv = simRound(nfcWC.winners, "Divisional");
  // Championship
  const afcChamp = simRound(afcDiv.winners, "AFC Championship");
  const nfcChamp = simRound(nfcDiv.winners, "NFC Championship");

  // Super Bowl
  const sbHome = afcChamp.winners[0];
  const sbAway = nfcChamp.winners[0];
  const sbEng = new GameEngine(sbHome, sbAway);
  const sbResult = sbEng.simulateFull();
  const champion = sbResult.winner || sbHome;

  const body = $("modal-body");
  body.innerHTML = `
    <div class="champion-banner">
      <div class="champion-trophy">🏆</div>
      <div class="champion-title">Super Bowl Champion</div>
      <div class="champion-subtitle" style="font-size:1.4rem;font-weight:900;margin-top:8px">${champion.name}</div>
      <div class="champion-subtitle">${sbResult.home.score} – ${sbResult.away.score}${sbResult.overtime ? " (OT)" : ""}</div>
    </div>
    <div style="margin-top:16px">
      <div class="stat-row"><span class="stat-label">AFC Champion</span><span class="stat-value">${afcChamp.winners[0]?.name || "-"}</span></div>
      <div class="stat-row"><span class="stat-label">NFC Champion</span><span class="stat-value">${nfcChamp.winners[0]?.name || "-"}</span></div>
    </div>
    <div style="margin-top:20px">
      <button class="btn btn-primary" id="new-season-btn">Start New Season</button>
    </div>
  `;

  $("new-season-btn").addEventListener("click", () => {
    closeModal();
    showScreen("team-select");
    state.season = null;
    state.gameEngine = null;
    initTeamSelect();
  });
}

// ─── MODAL ───────────────────────────────────────────────────────────────────
$("modal-close").addEventListener("click", closeModal);
$("modal-overlay").addEventListener("click", e => {
  if (e.target === $("modal-overlay")) closeModal();
});

function closeModal() {
  $("modal-overlay").classList.add("hidden");
}

// ─── UTILITIES ───────────────────────────────────────────────────────────────
function ordinal(n) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ─── INIT ─────────────────────────────────────────────────────────────────────
window.addEventListener("DOMContentLoaded", () => {
  initTeamSelect();
  showScreen("team-select");
  $("nav-team-select").classList.add("active");
});
