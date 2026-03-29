const NFL_TEAMS = [
  // AFC East
  { id: "buf", name: "Buffalo Bills", abbr: "BUF", city: "Buffalo", conference: "AFC", division: "East", color: "#00338D", secondary: "#C60C30", rating: 88 },
  { id: "mia", name: "Miami Dolphins", abbr: "MIA", city: "Miami", conference: "AFC", division: "East", color: "#008E97", secondary: "#FC4C02", rating: 82 },
  { id: "ne", name: "New England Patriots", abbr: "NE", city: "New England", conference: "AFC", division: "East", color: "#002244", secondary: "#C60C30", rating: 79 },
  { id: "nyj", name: "New York Jets", abbr: "NYJ", city: "New York", conference: "AFC", division: "East", color: "#125740", secondary: "#FFFFFF", rating: 78 },
  // AFC North
  { id: "bal", name: "Baltimore Ravens", abbr: "BAL", city: "Baltimore", conference: "AFC", division: "North", color: "#241773", secondary: "#9E7C0C", rating: 90 },
  { id: "cin", name: "Cincinnati Bengals", abbr: "CIN", city: "Cincinnati", conference: "AFC", division: "North", color: "#FB4F14", secondary: "#000000", rating: 85 },
  { id: "cle", name: "Cleveland Browns", abbr: "CLE", city: "Cleveland", conference: "AFC", division: "North", color: "#311D00", secondary: "#FF3C00", rating: 77 },
  { id: "pit", name: "Pittsburgh Steelers", abbr: "PIT", city: "Pittsburgh", conference: "AFC", division: "North", color: "#FFB612", secondary: "#101820", rating: 81 },
  // AFC South
  { id: "hou", name: "Houston Texans", abbr: "HOU", city: "Houston", conference: "AFC", division: "South", color: "#03202F", secondary: "#A71930", rating: 84 },
  { id: "ind", name: "Indianapolis Colts", abbr: "IND", city: "Indianapolis", conference: "AFC", division: "South", color: "#002C5F", secondary: "#A2AAAD", rating: 80 },
  { id: "jax", name: "Jacksonville Jaguars", abbr: "JAX", city: "Jacksonville", conference: "AFC", division: "South", color: "#006778", secondary: "#9F792C", rating: 76 },
  { id: "ten", name: "Tennessee Titans", abbr: "TEN", city: "Tennessee", conference: "AFC", division: "South", color: "#0C2340", secondary: "#4B92DB", rating: 78 },
  // AFC West
  { id: "den", name: "Denver Broncos", abbr: "DEN", city: "Denver", conference: "AFC", division: "West", color: "#FB4F14", secondary: "#002244", rating: 82 },
  { id: "kc", name: "Kansas City Chiefs", abbr: "KC", city: "Kansas City", conference: "AFC", division: "West", color: "#E31837", secondary: "#FFB81C", rating: 95 },
  { id: "lv", name: "Las Vegas Raiders", abbr: "LV", city: "Las Vegas", conference: "AFC", division: "West", color: "#000000", secondary: "#A5ACAF", rating: 77 },
  { id: "lac", name: "Los Angeles Chargers", abbr: "LAC", city: "Los Angeles", conference: "AFC", division: "West", color: "#0080C6", secondary: "#FFC20E", rating: 83 },
  // NFC East
  { id: "dal", name: "Dallas Cowboys", abbr: "DAL", city: "Dallas", conference: "NFC", division: "East", color: "#003594", secondary: "#869397", rating: 86 },
  { id: "nyg", name: "New York Giants", abbr: "NYG", city: "New York", conference: "NFC", division: "East", color: "#0B2265", secondary: "#A71930", rating: 76 },
  { id: "phi", name: "Philadelphia Eagles", abbr: "PHI", city: "Philadelphia", conference: "NFC", division: "East", color: "#004C54", secondary: "#A5ACAF", rating: 89 },
  { id: "was", name: "Washington Commanders", abbr: "WAS", city: "Washington", conference: "NFC", division: "East", color: "#5A1414", secondary: "#FFB612", rating: 79 },
  // NFC North
  { id: "chi", name: "Chicago Bears", abbr: "CHI", city: "Chicago", conference: "NFC", division: "North", color: "#0B162A", secondary: "#C83803", rating: 78 },
  { id: "det", name: "Detroit Lions", abbr: "DET", city: "Detroit", conference: "NFC", division: "North", color: "#0076B6", secondary: "#B0B7BC", rating: 87 },
  { id: "gb", name: "Green Bay Packers", abbr: "GB", city: "Green Bay", conference: "NFC", division: "North", color: "#203731", secondary: "#FFB612", rating: 86 },
  { id: "min", name: "Minnesota Vikings", abbr: "MIN", city: "Minnesota", conference: "NFC", division: "North", color: "#4F2683", secondary: "#FFC62F", rating: 84 },
  // NFC South
  { id: "atl", name: "Atlanta Falcons", abbr: "ATL", city: "Atlanta", conference: "NFC", division: "South", color: "#A71930", secondary: "#000000", rating: 80 },
  { id: "car", name: "Carolina Panthers", abbr: "CAR", city: "Carolina", conference: "NFC", division: "South", color: "#0085CA", secondary: "#101820", rating: 74 },
  { id: "no", name: "New Orleans Saints", abbr: "NO", city: "New Orleans", conference: "NFC", division: "South", color: "#D3BC8D", secondary: "#101820", rating: 79 },
  { id: "tb", name: "Tampa Bay Buccaneers", abbr: "TB", city: "Tampa Bay", conference: "NFC", division: "South", color: "#D50A0A", secondary: "#FF7900", rating: 83 },
  // NFC West
  { id: "ari", name: "Arizona Cardinals", abbr: "ARI", city: "Arizona", conference: "NFC", division: "West", color: "#97233F", secondary: "#000000", rating: 76 },
  { id: "lar", name: "Los Angeles Rams", abbr: "LAR", city: "Los Angeles", conference: "NFC", division: "West", color: "#003594", secondary: "#FFA300", rating: 82 },
  { id: "sf", name: "San Francisco 49ers", abbr: "SF", city: "San Francisco", conference: "NFC", division: "West", color: "#AA0000", secondary: "#B3995D", rating: 91 },
  { id: "sea", name: "Seattle Seahawks", abbr: "SEA", city: "Seattle", conference: "NFC", division: "West", color: "#002244", secondary: "#69BE28", rating: 83 },
];

const PLAYER_NAMES = {
  QB: [["Patrick", "Mahomes"], ["Lamar", "Jackson"], ["Josh", "Allen"], ["Joe", "Burrow"], ["Jalen", "Hurts"],
       ["Brock", "Purdy"], ["Dak", "Prescott"], ["Justin", "Herbert"], ["Kyler", "Murray"], ["Sam", "Darnold"],
       ["Kirk", "Cousins"], ["Baker", "Mayfield"], ["Tua", "Tagovailoa"], ["Trevor", "Lawrence"], ["Jordan", "Love"]],
  RB: [["Derrick", "Henry"], ["Christian", "McCaffrey"], ["Saquon", "Barkley"], ["Josh", "Jacobs"], ["Tony", "Pollard"],
       ["Aaron", "Jones"], ["Travis", "Etienne"], ["De'Von", "Achane"], ["James", "Cook"], ["Breece", "Hall"]],
  WR: [["Tyreek", "Hill"], ["Davante", "Adams"], ["Stefon", "Diggs"], ["CeeDee", "Lamb"], ["Ja'Marr", "Chase"],
       ["Cooper", "Kupp"], ["Justin", "Jefferson"], ["A.J.", "Brown"], ["Deebo", "Samuel"], ["Drake", "London"]],
  TE: [["Travis", "Kelce"], ["Sam", "LaPorta"], ["Dalton", "Kincaid"], ["Mark", "Andrews"], ["T.J.", "Hockenson"]],
  K:  [["Justin", "Tucker"], ["Evan", "McPherson"], ["Tyler", "Bass"], ["Jake", "Elliott"], ["Brandon", "Aubrey"]],
};

function generateRoster(team) {
  const roster = {};
  const positionCounts = { QB: 1, RB: 2, WR: 3, TE: 1, K: 1 };
  const ratingBonus = Math.floor((team.rating - 75) / 5);

  for (const [pos, count] of Object.entries(positionCounts)) {
    roster[pos] = [];
    for (let i = 0; i < count; i++) {
      const namePool = PLAYER_NAMES[pos];
      const nameIdx = Math.floor(Math.random() * namePool.length);
      const [first, last] = namePool[nameIdx];
      const baseRating = pos === "QB"
        ? team.rating + Math.floor(Math.random() * 6) - 2
        : 70 + ratingBonus + Math.floor(Math.random() * 15);
      roster[pos].push({
        name: `${first} ${last}`,
        pos,
        rating: Math.min(99, Math.max(60, baseRating)),
        stats: { passYds: 0, passTD: 0, passInt: 0, rushYds: 0, rushTD: 0, recYds: 0, recTD: 0, rec: 0, fgMade: 0, fgAtt: 0, xpMade: 0 },
      });
    }
  }
  return roster;
}
