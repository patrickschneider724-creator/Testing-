// NFL Game Simulation Engine

class GameEngine {
  constructor(homeTeam, awayTeam) {
    this.home = { ...homeTeam, score: 0, roster: generateRoster(homeTeam), timeouts: 3 };
    this.away = { ...awayTeam, score: 0, roster: generateRoster(awayTeam), timeouts: 3 };
    this.quarter = 1;
    this.gameClock = 900; // 15 minutes in seconds
    this.possession = Math.random() < 0.5 ? "home" : "away";
    this.ballOn = 25; // yard line
    this.down = 1;
    this.yardsToGo = 10;
    this.playLog = [];
    this.isOver = false;
    this.overtime = false;
    this.driveLog = [];
    this.currentDrive = { plays: 0, yards: 0, startYard: 25 };
  }

  get offense() { return this.possession === "home" ? this.home : this.away; }
  get defense() { return this.possession === "home" ? this.away : this.home; }

  rng(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
  rngFloat() { return Math.random(); }

  // Rating-based probability modifier (0.8 - 1.2 scale)
  ratingMod(rating) { return 0.7 + (rating / 99) * 0.6; }

  simulatePlay() {
    if (this.isOver) return null;

    const offRating = this.offense.rating;
    const defRating = this.defense.rating;
    const ratingDiff = offRating - defRating;

    // Choose play type
    const fieldPos = this.ballOn;
    const isRedZone = fieldPos >= 80;
    const isGoalLine = fieldPos >= 95;
    const longYards = this.yardsToGo >= 8;

    // Play type weights
    let passWeight = 55 + (longYards ? 15 : 0) + (isRedZone ? -10 : 0);
    let rushWeight = 100 - passWeight;

    const playType = this.rngFloat() * 100 < passWeight ? "pass" : "rush";
    let play = null;

    if (playType === "pass") {
      play = this.simulatePass(ratingDiff, isRedZone, isGoalLine);
    } else {
      play = this.simulateRush(ratingDiff, isRedZone, isGoalLine);
    }

    this.applyPlay(play);
    return play;
  }

  simulatePass(ratingDiff, isRedZone, isGoalLine) {
    const qb = this.offense.roster.QB[0];
    const receivers = [
      ...this.offense.roster.WR,
      ...this.offense.roster.TE,
      ...this.offense.roster.RB,
    ];
    const target = receivers[this.rng(0, receivers.length - 1)];
    const qbMod = this.ratingMod(qb.rating);
    const completionChance = 0.62 + (ratingDiff * 0.003) * qbMod;

    // Sack chance
    if (this.rngFloat() < 0.065 - (ratingDiff * 0.001)) {
      const sackYards = this.rng(3, 12);
      qb.stats.passYds -= sackYards;
      return {
        type: "sack",
        yards: -sackYards,
        player: qb.name,
        description: `${qb.name} is sacked for a loss of ${sackYards} yards!`,
        turnover: false,
      };
    }

    // Interception chance
    if (this.rngFloat() < 0.04 - (ratingDiff * 0.001)) {
      qb.stats.passInt++;
      return {
        type: "interception",
        yards: 0,
        player: qb.name,
        description: `${qb.name}'s pass is intercepted!`,
        turnover: true,
        turnoverType: "interception",
      };
    }

    if (this.rngFloat() < completionChance) {
      // Completion
      let gain;
      if (isGoalLine) {
        gain = this.rng(0, 8);
      } else if (isRedZone) {
        gain = this.rng(2, 20);
      } else {
        // Various route depths
        const routeType = this.rngFloat();
        if (routeType < 0.4) gain = this.rng(1, 8);       // short
        else if (routeType < 0.75) gain = this.rng(6, 18); // intermediate
        else gain = this.rng(15, 45);                       // deep
      }

      gain = Math.round(gain * this.ratingMod(target.rating));
      const isTD = (this.ballOn + gain) >= 100;
      if (isTD) gain = 100 - this.ballOn;

      qb.stats.passYds += gain;
      target.stats.recYds += gain;
      target.stats.rec++;
      if (isTD) {
        qb.stats.passTD++;
        target.stats.recTD++;
      }

      return {
        type: "pass_complete",
        yards: gain,
        player: qb.name,
        receiver: target.name,
        touchdown: isTD,
        description: isTD
          ? `${qb.name} fires a ${gain}-yard TD pass to ${target.name}!`
          : `${qb.name} completes to ${target.name} for ${gain} yard${gain !== 1 ? "s" : ""}.`,
        turnover: false,
      };
    } else {
      qb.stats.passYds += 0;
      return {
        type: "incomplete",
        yards: 0,
        player: qb.name,
        receiver: target.name,
        description: `${qb.name}'s pass intended for ${target.name} falls incomplete.`,
        turnover: false,
      };
    }
  }

  simulateRush(ratingDiff, isRedZone, isGoalLine) {
    const backs = this.offense.roster.RB;
    const runner = backs[this.rng(0, backs.length - 1)];
    const runMod = this.ratingMod(runner.rating);

    let gain;
    if (isGoalLine) {
      gain = this.rng(-1, 4);
    } else {
      const runType = this.rngFloat();
      if (runType < 0.15) gain = this.rng(-3, 0);       // stuff
      else if (runType < 0.55) gain = this.rng(1, 5);   // short
      else if (runType < 0.85) gain = this.rng(4, 12);  // average
      else gain = this.rng(10, 30);                      // big run
    }

    gain = Math.round(gain * runMod * (1 + ratingDiff * 0.005));
    const isTD = (this.ballOn + gain) >= 100;
    if (isTD) gain = 100 - this.ballOn;

    runner.stats.rushYds += Math.max(gain, 0);
    if (isTD) runner.stats.rushTD++;

    return {
      type: "rush",
      yards: gain,
      player: runner.name,
      touchdown: isTD,
      description: isTD
        ? `${runner.name} punches it in from ${100 - this.ballOn} yards out! TOUCHDOWN!`
        : gain > 0
          ? `${runner.name} rushes for ${gain} yard${gain !== 1 ? "s" : ""}.`
          : `${runner.name} is stopped for a loss of ${Math.abs(gain)} yard${Math.abs(gain) !== 1 ? "s" : ""}.`,
      turnover: false,
    };
  }

  simulatePunt() {
    const puntDist = this.rng(35, 55);
    const newPos = Math.min(100 - (this.ballOn + puntDist), 80);
    const fairCatch = this.rngFloat() < 0.5;
    const returnYards = fairCatch ? 0 : this.rng(0, 15);
    const finalPos = Math.max(20, 100 - newPos - returnYards);
    return {
      type: "punt",
      yards: puntDist,
      description: fairCatch
        ? `Punt travels ${puntDist} yards. Fair catch called.`
        : `Punt travels ${puntDist} yards, returned ${returnYards} yards.`,
      newBallOn: finalPos,
    };
  }

  simulateFieldGoal() {
    const distance = (100 - this.ballOn) + 17; // +17 for end zone + snap
    const kicker = this.offense.roster.K[0];
    const kickerMod = this.ratingMod(kicker.rating);
    const basePct = distance <= 30 ? 0.97
      : distance <= 40 ? 0.88
      : distance <= 50 ? 0.76
      : distance <= 55 ? 0.63
      : 0.48;
    const made = this.rngFloat() < basePct * kickerMod;

    kicker.stats.fgAtt++;
    if (made) kicker.stats.fgMade++;

    return {
      type: "field_goal",
      made,
      distance,
      player: kicker.name,
      description: made
        ? `${kicker.name} splits the uprights! ${distance}-yard field goal is GOOD!`
        : `${kicker.name}'s ${distance}-yard field goal attempt is NO GOOD!`,
    };
  }

  simulateExtraPoint() {
    const kicker = this.offense.roster.K[0];
    const made = this.rngFloat() < 0.94 * this.ratingMod(kicker.rating);
    kicker.stats.xpMade += made ? 1 : 0;
    return { made, description: made ? "Extra point is good!" : "Extra point is no good!" };
  }

  applyPlay(play) {
    if (!play) return;
    const clockUsed = play.type === "incomplete" ? this.rng(30, 45) : this.rng(20, 45);
    this.gameClock -= clockUsed;
    this.currentDrive.plays++;

    if (play.turnover) {
      this.switchPossession(this.ballOn);
      this.playLog.push({ ...play, quarter: this.quarter, clock: this.formatClock() });
      return;
    }

    if (play.touchdown) {
      this.offense.score += 6;
      const xp = this.simulateExtraPoint();
      if (xp.made) this.offense.score += 1;
      play.description += ` ${xp.description}`;
      this.playLog.push({ ...play, quarter: this.quarter, clock: this.formatClock(), score: this.scoreString() });
      this.logDrive(true);
      this.switchPossession(25);
      return;
    }

    if (play.type === "field_goal") {
      if (play.made) {
        this.offense.score += 3;
        play.description += ` Score: ${this.scoreString()}`;
      }
      this.logDrive(false);
      this.switchPossession(25);
      this.playLog.push({ ...play, quarter: this.quarter, clock: this.formatClock() });
      return;
    }

    this.ballOn = Math.max(1, Math.min(99, this.ballOn + play.yards));
    this.currentDrive.yards += play.yards;
    this.yardsToGo -= play.yards;

    if (this.yardsToGo <= 0) {
      // First down
      this.down = 1;
      this.yardsToGo = 10;
      play.description += " First down!";
    } else {
      this.down++;
    }

    // 4th down decision
    if (this.down > 4) {
      // Turnover on downs
      play.turnover = true;
      play.turnoverType = "downs";
      play.description += " Turnover on downs!";
      this.logDrive(false);
      this.switchPossession(this.ballOn);
    }

    this.playLog.push({ ...play, quarter: this.quarter, clock: this.formatClock() });

    if (this.gameClock <= 0) {
      this.advanceQuarter();
    }
  }

  decideOnFourthDown() {
    const distance = 100 - this.ballOn;
    const fgDistance = distance + 17;
    const isLate = (this.quarter === 4 && this.gameClock < 180) ||
                   (this.quarter === 4 && Math.abs(this.offense.score - this.defense.score) > 8);

    if (fgDistance <= 52 && !isLate) return "fg";
    if (this.yardsToGo <= 2 && this.ballOn > 60) return "go";
    return "punt";
  }

  switchPossession(newBallOn) {
    this.possession = this.possession === "home" ? "away" : "home";
    this.ballOn = 100 - newBallOn;
    this.down = 1;
    this.yardsToGo = 10;
    this.currentDrive = { plays: 0, yards: 0, startYard: this.ballOn };
  }

  logDrive(score) {
    this.driveLog.push({ ...this.currentDrive, team: this.offense.abbr, score });
    this.currentDrive = { plays: 0, yards: 0, startYard: this.ballOn };
  }

  advanceQuarter() {
    if (this.quarter < 4) {
      this.quarter++;
      this.gameClock = 900;
      if (this.quarter === 3) {
        // Halftime - second half kickoff
        this.possession = this.possession === "home" ? "away" : "home";
        this.ballOn = 25;
        this.down = 1;
        this.yardsToGo = 10;
        this.home.timeouts = 3;
        this.away.timeouts = 3;
      }
    } else if (!this.isOver) {
      if (this.home.score !== this.away.score) {
        this.isOver = true;
      } else {
        // Overtime
        this.overtime = true;
        this.quarter = 5;
        this.gameClock = 600; // 10 minute OT
        this.playLog.push({ type: "info", description: "OVERTIME!", quarter: 5, clock: "10:00" });
        this.possession = Math.random() < 0.5 ? "home" : "away";
        this.ballOn = 25;
        this.down = 1;
        this.yardsToGo = 10;
      }
    }
  }

  formatClock() {
    const mins = Math.floor(Math.abs(this.gameClock) / 60);
    const secs = Math.abs(this.gameClock) % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }

  scoreString() {
    return `${this.home.abbr} ${this.home.score} - ${this.away.abbr} ${this.away.score}`;
  }

  // Simulate entire game and return result
  simulateFull() {
    let maxPlays = 300;
    let plays = 0;

    while (!this.isOver && plays < maxPlays) {
      if (this.gameClock <= 0) {
        this.advanceQuarter();
        continue;
      }

      // 4th down decision
      if (this.down === 4) {
        const decision = this.decideOnFourthDown();
        if (decision === "fg") {
          const fg = this.simulateFieldGoal();
          this.applyPlay(fg);
          plays++;
          continue;
        } else if (decision === "punt") {
          const punt = this.simulatePunt();
          this.playLog.push({ ...punt, quarter: this.quarter, clock: this.formatClock() });
          this.logDrive(false);
          this.switchPossession(punt.newBallOn);
          this.gameClock -= this.rng(25, 40);
          plays++;
          continue;
        }
        // else go for it, fall through to normal play
      }

      this.simulatePlay();
      plays++;

      // OT sudden death (after both teams have had a possession)
      if (this.overtime && this.home.score !== this.away.score) {
        this.isOver = true;
      }
    }

    this.isOver = true;
    return this.getResult();
  }

  // Simulate one drive worth of plays
  simulateDrive() {
    if (this.isOver) return [];
    const drivePlays = [];
    const startDriveCount = this.driveLog.length;

    while (!this.isOver && this.driveLog.length === startDriveCount) {
      if (this.gameClock <= 0) {
        this.advanceQuarter();
        if (this.isOver) break;
        continue;
      }

      if (this.down === 4) {
        const decision = this.decideOnFourthDown();
        if (decision === "fg") {
          const fg = this.simulateFieldGoal();
          this.applyPlay(fg);
          drivePlays.push(fg);
          break;
        } else if (decision === "punt") {
          const punt = this.simulatePunt();
          this.playLog.push({ ...punt, quarter: this.quarter, clock: this.formatClock() });
          this.logDrive(false);
          this.switchPossession(punt.newBallOn);
          this.gameClock -= this.rng(25, 40);
          drivePlays.push(punt);
          break;
        }
      }

      const play = this.simulatePlay();
      if (play) drivePlays.push(play);
      if (this.overtime && this.home.score !== this.away.score) {
        this.isOver = true;
      }
    }

    return drivePlays;
  }

  getResult() {
    const winner = this.home.score > this.away.score ? this.home
      : this.away.score > this.home.score ? this.away
      : null;
    return {
      home: { team: this.home, score: this.home.score },
      away: { team: this.away, score: this.away.score },
      winner,
      overtime: this.overtime,
      playLog: this.playLog,
      driveLog: this.driveLog,
    };
  }
}
