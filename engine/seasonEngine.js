// Season / Schedule Engine

class SeasonEngine {
  constructor() {
    this.teams = NFL_TEAMS.map(t => ({
      ...t,
      wins: 0,
      losses: 0,
      ties: 0,
      pointsFor: 0,
      pointsAgainst: 0,
      streak: 0, // positive = win streak, negative = loss streak
    }));
    this.week = 1;
    this.totalWeeks = 18;
    this.schedule = this.generateSchedule();
    this.results = [];
    this.playerTeam = null;
  }

  getTeam(id) { return this.teams.find(t => t.id === id); }

  generateSchedule() {
    const schedule = [];
    // Simple round-robin within divisions + cross-division matchups
    const teamIds = this.teams.map(t => t.id);
    const divisions = {};
    for (const t of this.teams) {
      const key = `${t.conference}_${t.division}`;
      if (!divisions[key]) divisions[key] = [];
      divisions[key].push(t.id);
    }

    // Each team plays 18 games
    for (let week = 1; week <= 18; week++) {
      const weekGames = [];
      const scheduled = new Set();

      // Shuffle teams for pairing
      const shuffled = [...teamIds].sort(() => Math.random() - 0.5);
      for (let i = 0; i < shuffled.length - 1; i += 2) {
        const home = shuffled[i];
        const away = shuffled[i + 1];
        if (!scheduled.has(home) && !scheduled.has(away)) {
          scheduled.add(home);
          scheduled.add(away);
          weekGames.push({ home, away, week, played: false });
        }
      }
      schedule.push(weekGames);
    }
    return schedule;
  }

  getWeekSchedule(week = null) {
    const w = week ?? this.week;
    return this.schedule[w - 1] || [];
  }

  simulateWeek(playerGameResult = null) {
    const weekGames = this.schedule[this.week - 1];
    const weekResults = [];

    for (const game of weekGames) {
      if (game.played) continue;

      let result;
      if (playerGameResult && (game.home === this.playerTeam || game.away === this.playerTeam)) {
        result = playerGameResult;
      } else {
        const homeTeam = this.teams.find(t => t.id === game.home);
        const awayTeam = this.teams.find(t => t.id === game.away);
        const engine = new GameEngine(homeTeam, awayTeam);
        result = engine.simulateFull();
      }

      game.played = true;
      game.result = result;
      weekResults.push(result);

      // Update standings
      const home = this.getTeam(game.home);
      const away = this.getTeam(game.away);
      const hs = result.home.score;
      const as = result.away.score;

      home.pointsFor += hs;
      home.pointsAgainst += as;
      away.pointsFor += as;
      away.pointsAgainst += hs;

      if (hs > as) {
        home.wins++;
        away.losses++;
        home.streak = home.streak >= 0 ? home.streak + 1 : 1;
        away.streak = away.streak <= 0 ? away.streak - 1 : -1;
      } else if (as > hs) {
        away.wins++;
        home.losses++;
        away.streak = away.streak >= 0 ? away.streak + 1 : 1;
        home.streak = home.streak <= 0 ? home.streak - 1 : -1;
      } else {
        home.ties++;
        away.ties++;
      }
    }

    this.results.push({ week: this.week, games: weekResults });
    this.week++;
    return weekResults;
  }

  getStandings() {
    const conferences = { AFC: {}, NFC: {} };
    for (const conf of ["AFC", "NFC"]) {
      for (const div of ["East", "North", "South", "West"]) {
        conferences[conf][div] = this.teams
          .filter(t => t.conference === conf && t.division === div)
          .sort((a, b) => {
            const apct = a.wins / (a.wins + a.losses + a.ties || 1);
            const bpct = b.wins / (b.wins + b.losses + b.ties || 1);
            return bpct - apct;
          });
      }
    }
    return conferences;
  }

  getPlayoffTeams() {
    const standings = this.getStandings();
    const playoffs = { AFC: [], NFC: [] };

    for (const conf of ["AFC", "NFC"]) {
      // 4 division winners
      const divWinners = [];
      for (const div of ["East", "North", "South", "West"]) {
        divWinners.push(standings[conf][div][0]);
      }
      divWinners.sort((a, b) => {
        const apct = a.wins / (a.wins + a.losses + a.ties || 1);
        const bpct = b.wins / (b.wins + b.losses + b.ties || 1);
        return bpct - apct;
      });

      // 3 wildcard teams
      const nonWinners = this.teams
        .filter(t => t.conference === conf && !divWinners.includes(t))
        .sort((a, b) => {
          const apct = a.wins / (a.wins + a.losses + a.ties || 1);
          const bpct = b.wins / (b.wins + b.losses + b.ties || 1);
          return bpct - apct;
        })
        .slice(0, 3);

      playoffs[conf] = [...divWinners, ...nonWinners];
    }
    return playoffs;
  }

  isSeasonOver() {
    return this.week > this.totalWeeks;
  }
}
