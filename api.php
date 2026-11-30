<?php
$allowedOrigins = [
    'https://challengers-handball-arena.vercel.app',
    'https://challengers-arena.rf.gd'
];
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, $allowedOrigins, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
} elseif (!empty($origin)) {
    header('Access-Control-Allow-Origin: ' . $origin);
} else {
    header('Access-Control-Allow-Origin: *');
}
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

$host = 'sql104.infinityfree.com';
$user = 'if0_43575069';
$password = 'wfIG5XWb5qkI';
$dbname = 'if0_43575069_challengers_db';

mysqli_report(MYSQLI_REPORT_OFF);
$conn = @new mysqli($host, $user, $password, $dbname);
if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Database connection failed: ' . $conn->connect_error,
    ]);
    exit();
}
$conn->set_charset('utf8mb4');

// Ensure all database tables exist
@$conn->query(
    "CREATE TABLE IF NOT EXISTS clubs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        club_name VARCHAR(100) NOT NULL,
        logo_url VARCHAR(255) DEFAULT 'assets/logos/default.png',
        generations VARCHAR(255) DEFAULT '2014',
        location VARCHAR(150) NOT NULL DEFAULT 'Cairo',
        gender VARCHAR(50) DEFAULT 'Boys & Girls',
        INDEX idx_club_name (club_name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
);

@$conn->query(
    "CREATE TABLE IF NOT EXISTS tournaments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        division ENUM('Boys', 'Girls') NOT NULL DEFAULT 'Boys',
        birth_year VARCHAR(50) NOT NULL DEFAULT '2014',
        format_type VARCHAR(100) NOT NULL DEFAULT 'League',
        description TEXT DEFAULT NULL,
        status VARCHAR(20) DEFAULT 'Active',
        max_teams INT DEFAULT 16,
        current_teams INT DEFAULT 0,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_t_name (name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
);

@$conn->query(
    "CREATE TABLE IF NOT EXISTS tournament_rounds (
        id INT AUTO_INCREMENT PRIMARY KEY,
        tournament_id INT NOT NULL,
        round_name VARCHAR(100) NOT NULL,
        group_count INT NOT NULL DEFAULT 1,
        max_teams_per_group INT NOT NULL DEFAULT 6,
        qualified_count INT NOT NULL DEFAULT 2,
        INDEX idx_tr_t (tournament_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
);

@$conn->query(
    "CREATE TABLE IF NOT EXISTS tournament_groups (
        id INT AUTO_INCREMENT PRIMARY KEY,
        tournament_id INT NOT NULL,
        group_name VARCHAR(100) NOT NULL,
        max_teams INT NOT NULL DEFAULT 6,
        qualified_count INT NOT NULL DEFAULT 2,
        round_id INT DEFAULT NULL,
        INDEX idx_tg_t (tournament_id),
        INDEX idx_tg_r (round_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
);

@$conn->query(
    "CREATE TABLE IF NOT EXISTS group_teams (
        id INT AUTO_INCREMENT PRIMARY KEY,
        group_id INT NOT NULL,
        team_name VARCHAR(100) NOT NULL,
        round_id INT DEFAULT NULL,
        slot_index INT NOT NULL DEFAULT 0,
        INDEX idx_gt_g (group_id),
        INDEX idx_gt_r (round_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
);

@$conn->query(
    "CREATE TABLE IF NOT EXISTS matches (
        id INT AUTO_INCREMENT PRIMARY KEY,
        tournament_id INT NOT NULL,
        round_id INT NOT NULL DEFAULT 0,
        group_id INT NOT NULL DEFAULT 0,
        home_team VARCHAR(100) NOT NULL,
        away_team VARCHAR(100) NOT NULL,
        home_score INT DEFAULT 0,
        away_score INT DEFAULT 0,
        match_status VARCHAR(50) DEFAULT 'Scheduled',
        match_date DATETIME DEFAULT NULL,
        stage VARCHAR(100) DEFAULT 'Primary Round - Group A',
        week_number INT NOT NULL DEFAULT 1,
        location VARCHAR(255) DEFAULT 'Home Ground',
        INDEX idx_m_t (tournament_id),
        INDEX idx_m_r (round_id),
        INDEX idx_m_g (group_id),
        INDEX idx_m_date (match_date)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
);

@$conn->query(
    "CREATE TABLE IF NOT EXISTS standings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        tournament_id INT NOT NULL,
        round_id INT NOT NULL DEFAULT 0,
        team_name VARCHAR(100) NOT NULL,
        played INT DEFAULT 0,
        won INT DEFAULT 0,
        drawn INT DEFAULT 0,
        lost INT DEFAULT 0,
        points INT DEFAULT 0,
        goals_for INT DEFAULT 0,
        goals_against INT DEFAULT 0,
        INDEX idx_s_t (tournament_id),
        INDEX idx_s_r (round_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
);

@$conn->query(
    "CREATE TABLE IF NOT EXISTS round_qualification_rules (
        id INT AUTO_INCREMENT PRIMARY KEY,
        tournament_id INT NOT NULL,
        target_round_id INT NOT NULL,
        target_group_id INT NOT NULL,
        slot_index INT NOT NULL,
        source_round_id INT NOT NULL,
        source_group_id INT NOT NULL,
        source_rank INT NOT NULL,
        INDEX idx_rqr_t (tournament_id, target_round_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
);

// Ensure generations column supports multiple values (same as clubs.php)
@$conn->query("ALTER TABLE clubs MODIFY COLUMN generations VARCHAR(255) DEFAULT '2014'");

// Ensure matches table supports week_number, round_id, and group_id
$weekColCheck = @$conn->query("SHOW COLUMNS FROM matches LIKE 'week_number'");
if ($weekColCheck && $weekColCheck->num_rows === 0) {
    @$conn->query("ALTER TABLE matches ADD COLUMN week_number INT NOT NULL DEFAULT 1 AFTER stage");
}
$matchRoundCol = @$conn->query("SHOW COLUMNS FROM matches LIKE 'round_id'");
if ($matchRoundCol && $matchRoundCol->num_rows === 0) {
    @$conn->query("ALTER TABLE matches ADD COLUMN round_id INT NOT NULL DEFAULT 0 AFTER tournament_id");
}
$matchGroupCol = @$conn->query("SHOW COLUMNS FROM matches LIKE 'group_id'");
if ($matchGroupCol && $matchGroupCol->num_rows === 0) {
    @$conn->query("ALTER TABLE matches ADD COLUMN group_id INT NOT NULL DEFAULT 0 AFTER round_id");
}

// Ensure standings table supports round_id so each round maintains separate standings
$standRoundCol = @$conn->query("SHOW COLUMNS FROM standings LIKE 'round_id'");
if ($standRoundCol && $standRoundCol->num_rows === 0) {
    @$conn->query("ALTER TABLE standings ADD COLUMN round_id INT NOT NULL DEFAULT 0 AFTER tournament_id");
}

// Ensure group_teams supports deterministic slot ordering for auto-qualification
$gtSlotCol = @$conn->query("SHOW COLUMNS FROM group_teams LIKE 'slot_index'");
if ($gtSlotCol && $gtSlotCol->num_rows === 0) {
    @$conn->query("ALTER TABLE group_teams ADD COLUMN slot_index INT NOT NULL DEFAULT 0");
}

// Ensure tournament_rounds and tournament_groups support max_teams_per_group
$trMaxCol = @$conn->query("SHOW COLUMNS FROM tournament_rounds LIKE 'max_teams_per_group'");
if ($trMaxCol && $trMaxCol->num_rows === 0) {
    @$conn->query("ALTER TABLE tournament_rounds ADD COLUMN max_teams_per_group INT NOT NULL DEFAULT 6 AFTER group_count");
}

$tgMaxCol = @$conn->query("SHOW COLUMNS FROM tournament_groups LIKE 'max_teams'");
if ($tgMaxCol && $tgMaxCol->num_rows === 0) {
    @$conn->query("ALTER TABLE tournament_groups ADD COLUMN max_teams INT NOT NULL DEFAULT 6 AFTER group_name");
}

$trQualCol = @$conn->query("SHOW COLUMNS FROM tournament_rounds LIKE 'qualified_count'");
if ($trQualCol && $trQualCol->num_rows === 0) {
    @$conn->query("ALTER TABLE tournament_rounds ADD COLUMN qualified_count INT NOT NULL DEFAULT 2 AFTER max_teams_per_group");
}

$tgQualCol = @$conn->query("SHOW COLUMNS FROM tournament_groups LIKE 'qualified_count'");
if ($tgQualCol && $tgQualCol->num_rows === 0) {
    @$conn->query("ALTER TABLE tournament_groups ADD COLUMN qualified_count INT NOT NULL DEFAULT 2 AFTER max_teams");
}

@$conn->query(
    "CREATE TABLE IF NOT EXISTS round_qualification_rules (
        id INT AUTO_INCREMENT PRIMARY KEY,
        tournament_id INT NOT NULL,
        target_round_id INT NOT NULL,
        target_group_id INT NOT NULL,
        slot_index INT NOT NULL,
        source_round_id INT NOT NULL,
        source_group_id INT NOT NULL,
        source_rank INT NOT NULL,
        INDEX idx_rqr_t (tournament_id, target_round_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
);

@$conn->query(
    "CREATE TABLE IF NOT EXISTS app_meta (
        meta_key VARCHAR(100) PRIMARY KEY,
        meta_value VARCHAR(255) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
);

@$conn->query(
    "CREATE TABLE IF NOT EXISTS app_users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(100) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        full_name VARCHAR(150) NOT NULL,
        phone VARCHAR(50) DEFAULT NULL,
        user_type ENUM('player', 'coach', 'referee', 'parent', 'fan') DEFAULT 'fan',
        role ENUM('admin', 'viewer') NOT NULL DEFAULT 'viewer',
        subscription_tier ENUM('free', 'vip') NOT NULL DEFAULT 'free',
        preferred_generation VARCHAR(50) DEFAULT '2014',
        preferred_gender ENUM('Boys', 'Girls') DEFAULT 'Boys',
        followed_club_id INT DEFAULT NULL,
        followed_club_name VARCHAR(150) DEFAULT NULL,
        followed_tournaments TEXT DEFAULT NULL,
        followed_clubs TEXT DEFAULT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
);

// Add missing columns if table already existed without them
@$conn->query("ALTER TABLE app_users ADD COLUMN phone VARCHAR(50) DEFAULT NULL");
@$conn->query("ALTER TABLE app_users ADD COLUMN user_type ENUM('player', 'coach', 'referee', 'parent', 'fan') DEFAULT 'fan'");
@$conn->query("ALTER TABLE app_users ADD COLUMN subscription_tier ENUM('free', 'vip') NOT NULL DEFAULT 'free'");
@$conn->query("ALTER TABLE app_users ADD COLUMN preferred_generation VARCHAR(50) DEFAULT '2014'");
@$conn->query("ALTER TABLE app_users ADD COLUMN preferred_gender ENUM('Boys', 'Girls') DEFAULT 'Boys'");
@$conn->query("ALTER TABLE app_users ADD COLUMN followed_club_id INT DEFAULT NULL");
@$conn->query("ALTER TABLE app_users ADD COLUMN followed_club_name VARCHAR(150) DEFAULT NULL");
@$conn->query("ALTER TABLE app_users ADD COLUMN followed_tournaments TEXT DEFAULT NULL");
@$conn->query("ALTER TABLE app_users ADD COLUMN followed_clubs TEXT DEFAULT NULL");
@$conn->query("ALTER TABLE app_users ADD COLUMN allowed_generations TEXT DEFAULT NULL");
@$conn->query("ALTER TABLE app_users ADD COLUMN allowed_tournaments TEXT DEFAULT NULL");
@$conn->query("ALTER TABLE app_users ADD COLUMN allowed_clubs TEXT DEFAULT NULL");

@$conn->query(
    "CREATE TABLE IF NOT EXISTS app_notifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        tournament_id INT DEFAULT NULL,
        club_id INT DEFAULT NULL,
        club_name VARCHAR(150) DEFAULT NULL,
        generation VARCHAR(50) DEFAULT NULL,
        title VARCHAR(200) NOT NULL,
        message TEXT NOT NULL,
        type VARCHAR(50) DEFAULT 'update',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
);

// Seed default admin and viewer if app_users is empty
$uCount = @$conn->query("SELECT COUNT(*) AS c FROM app_users");
if ($uCount && (int)$uCount->fetch_assoc()['c'] === 0) {
    @$conn->query("INSERT INTO app_users (username, password_hash, full_name, role) VALUES ('admin', 'admin', 'Administrator', 'admin')");
    @$conn->query("INSERT INTO app_users (username, password_hash, full_name, role) VALUES ('viewer', 'viewer', 'Guest Viewer', 'viewer')");
}

function respond($data, int $status = 200): void {
    http_response_code($status);
    echo json_encode($data);
    exit();
}

function getJsonBody(): array {
    $raw = file_get_contents('php://input');
    if (empty($raw)) {
        return $_POST;
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : $_POST;
}

function ensureStandingRow(mysqli $conn, int $tournamentId, int $roundId, string $teamName): void {
    $chk = $conn->prepare("SELECT id FROM standings WHERE tournament_id = ? AND round_id = ? AND team_name = ?");
    if (!$chk) return;
    $chk->bind_param('iis', $tournamentId, $roundId, $teamName);
    $chk->execute();
    $exists = $chk->get_result()->num_rows > 0;
    $chk->close();
    if (!$exists) {
        $ins = $conn->prepare("INSERT INTO standings (tournament_id, round_id, team_name, played, won, drawn, lost, goals_for, goals_against, points) VALUES (?, ?, ?, 0, 0, 0, 0, 0, 0, 0)");
        if ($ins) {
            $ins->bind_param('iis', $tournamentId, $roundId, $teamName);
            $ins->execute();
            $ins->close();
        }
    }
}

/**
 * Apply or revert a finished match's effect on standings.
 * Scoring rule preserved from tournament_details.php: Win = 3, Draw = 2, Loss = 1.
 */
function adjustStandingsForMatch(mysqli $conn, int $tournamentId, int $roundId, string $home, string $away, int $homeScore, int $awayScore, int $direction): void {
    ensureStandingRow($conn, $tournamentId, $roundId, $home);
    ensureStandingRow($conn, $tournamentId, $roundId, $away);

    $homeWin = ($homeScore > $awayScore) ? 1 : 0;
    $awayWin = ($awayScore > $homeScore) ? 1 : 0;
    $draw = ($homeScore === $awayScore) ? 1 : 0;
    $homeLoss = ($homeScore < $awayScore) ? 1 : 0;
    $awayLoss = ($awayScore < $homeScore) ? 1 : 0;

    $homePts = ($homeWin * 3) + ($draw * 2) + ($homeLoss * 1);
    $awayPts = ($awayWin * 3) + ($draw * 2) + ($awayLoss * 1);

    $d = $direction >= 0 ? 1 : -1;

    $stmt = $conn->prepare(
        "UPDATE standings
         SET played = played + ?,
             won = won + ?,
             drawn = drawn + ?,
             lost = lost + ?,
             goals_for = goals_for + ?,
             goals_against = goals_against + ?,
             points = points + ?
         WHERE tournament_id = ? AND round_id = ? AND team_name = ?"
    );

    if ($stmt) {
        $p = $d;
        $w = $homeWin * $d;
        $dr = $draw * $d;
        $l = $homeLoss * $d;
        $gf = $homeScore * $d;
        $ga = $awayScore * $d;
        $pts = $homePts * $d;
        $stmt->bind_param('iiiiiiiiis', $p, $w, $dr, $l, $gf, $ga, $pts, $tournamentId, $roundId, $home);
        $stmt->execute();

        $w2 = $awayWin * $d;
        $l2 = $awayLoss * $d;
        $gf2 = $awayScore * $d;
        $ga2 = $homeScore * $d;
        $pts2 = $awayPts * $d;
        $stmt->bind_param('iiiiiiiiis', $p, $w2, $dr, $l2, $gf2, $ga2, $pts2, $tournamentId, $roundId, $away);
        $stmt->execute();
        $stmt->close();
    }
}

function resyncTournamentStandings(mysqli $conn, int $tournamentId): void {
    $conn->query("UPDATE standings SET played = 0, won = 0, drawn = 0, lost = 0, goals_for = 0, goals_against = 0, points = 0 WHERE tournament_id = $tournamentId");

    $matchesRes = $conn->query("SELECT * FROM matches WHERE tournament_id = $tournamentId AND match_status = 'Finished'");
    if ($matchesRes) {
        while ($m = $matchesRes->fetch_assoc()) {
            $roundId = (int)($m['round_id'] ?? 0);
            adjustStandingsForMatch(
                $conn,
                $tournamentId,
                $roundId,
                $m['home_team'],
                $m['away_team'],
                (int)$m['home_score'],
                (int)$m['away_score'],
                1
            );
        }
    }
}

/**
 * Automatically updates downstream round teams, standings, and scheduled fixtures
 * whenever upstream group standings change.
 */
function syncQualificationRounds(mysqli $conn, int $tournamentId): int {
    $rulesRes = $conn->query(
        "SELECT * FROM round_qualification_rules
         WHERE tournament_id = $tournamentId
         ORDER BY target_round_id ASC, target_group_id ASC, slot_index ASC"
    );
    if (!$rulesRes || $rulesRes->num_rows === 0) {
        return 0;
    }

    $rules = [];
    while ($r = $rulesRes->fetch_assoc()) {
        $rules[] = $r;
    }

    $updatedSlots = 0;
    $rankedCache = [];

    foreach ($rules as $rule) {
        $srcRoundId = (int)$rule['source_round_id'];
        $srcGroupId = (int)$rule['source_group_id'];
        $srcRank = (int)$rule['source_rank'];
        $tgtRoundId = (int)$rule['target_round_id'];
        $tgtGroupId = (int)$rule['target_group_id'];
        $slotIndex = (int)$rule['slot_index'];

        if (!isset($rankedCache[$srcGroupId])) {
            $ranked = [];
            $q = $conn->query(
                "SELECT gt.team_name
                 FROM group_teams gt
                 LEFT JOIN standings s
                   ON gt.team_name = s.team_name
                  AND s.tournament_id = $tournamentId
                  AND s.round_id = $srcRoundId
                 WHERE gt.group_id = $srcGroupId
                 ORDER BY COALESCE(s.points, 0) DESC,
                          (COALESCE(s.goals_for, 0) - COALESCE(s.goals_against, 0)) DESC,
                          COALESCE(s.goals_for, 0) DESC,
                          COALESCE(s.won, 0) DESC,
                          gt.slot_index ASC,
                          gt.id ASC"
            );
            if ($q) {
                while ($row = $q->fetch_assoc()) {
                    $ranked[] = $row['team_name'];
                }
            }
            $rankedCache[$srcGroupId] = $ranked;
        }

        $newTeam = $rankedCache[$srcGroupId][$srcRank] ?? null;
        if (!$newTeam) {
            continue;
        }

        // Find existing slot entry in target group
        $slotRes = $conn->query("SELECT id, team_name FROM group_teams WHERE group_id = $tgtGroupId AND slot_index = $slotIndex LIMIT 1");
        $slotRow = $slotRes ? $slotRes->fetch_assoc() : null;

        if (!$slotRow) {
            $ins = $conn->prepare("INSERT INTO group_teams (group_id, round_id, team_name, slot_index) VALUES (?, ?, ?, ?)");
            $ins->bind_param('iisi', $tgtGroupId, $tgtRoundId, $newTeam, $slotIndex);
            $ins->execute();
            $ins->close();
            ensureStandingRow($conn, $tournamentId, $tgtRoundId, $newTeam);
            $updatedSlots++;
            // Clear target cache if downstream depends on this group
            unset($rankedCache[$tgtGroupId]);
            continue;
        }

        $oldTeam = $slotRow['team_name'];
        if ($oldTeam !== $newTeam) {
            $gtId = (int)$slotRow['id'];
            $updGt = $conn->prepare("UPDATE group_teams SET team_name = ? WHERE id = ?");
            $updGt->bind_param('si', $newTeam, $gtId);
            $updGt->execute();
            $updGt->close();

            ensureStandingRow($conn, $tournamentId, $tgtRoundId, $newTeam);

            // Update scheduled (unplayed) fixtures in the target group
            $updHome = $conn->prepare("UPDATE matches SET home_team = ? WHERE tournament_id = ? AND group_id = ? AND match_status = 'Scheduled' AND home_team = ?");
            $updHome->bind_param('siis', $newTeam, $tournamentId, $tgtGroupId, $oldTeam);
            $updHome->execute();
            $updHome->close();

            $updAway = $conn->prepare("UPDATE matches SET away_team = ? WHERE tournament_id = ? AND group_id = ? AND match_status = 'Scheduled' AND away_team = ?");
            $updAway->bind_param('siis', $newTeam, $tournamentId, $tgtGroupId, $oldTeam);
            $updAway->execute();
            $updAway->close();

            $updatedSlots++;
            unset($rankedCache[$tgtGroupId]);
        } else {
            ensureStandingRow($conn, $tournamentId, $tgtRoundId, $newTeam);
        }
    }

    return $updatedSlots;
}

function importRepublic2014(mysqli $conn, bool $forceReplace = false): array {
    $seedFile = __DIR__ . '/republic_2014_seed.json';
    if (!file_exists($seedFile)) {
        return ['success' => false, 'error' => 'Seed file republic_2014_seed.json not found.'];
    }
    $seed = json_decode(file_get_contents($seedFile), true);
    if (!is_array($seed)) {
        return ['success' => false, 'error' => 'Invalid seed JSON.'];
    }

    $tInfo = $seed['tournament'];
    $tName = $tInfo['name'];

    $chkT = $conn->prepare("SELECT id FROM tournaments WHERE name = ?");
    if (!$chkT) {
        return ['success' => false, 'error' => 'Database prepare error for tournaments check: ' . $conn->error];
    }
    $chkT->bind_param('s', $tName);
    $chkT->execute();
    $existingT = $chkT->get_result()->fetch_assoc();
    $chkT->close();

    if ($existingT && !$forceReplace) {
        return ['success' => true, 'tournament_id' => (int)$existingT['id'], 'already_exists' => true];
    }

    if ($existingT && $forceReplace) {
        $oldTid = (int)$existingT['id'];
        $conn->query("DELETE FROM round_qualification_rules WHERE tournament_id = $oldTid");
        $conn->query("DELETE FROM matches WHERE tournament_id = $oldTid");
        $conn->query("DELETE FROM standings WHERE tournament_id = $oldTid");
        $conn->query("DELETE FROM group_teams WHERE group_id IN (SELECT id FROM tournament_groups WHERE tournament_id = $oldTid)");
        $conn->query("DELETE FROM tournament_groups WHERE tournament_id = $oldTid");
        $conn->query("DELETE FROM tournament_rounds WHERE tournament_id = $oldTid");
        $conn->query("DELETE FROM tournaments WHERE id = $oldTid");
    }

    // 1. Ensure all 72 clubs exist with 2014 generation
    $chkClub = $conn->prepare("SELECT id, generations FROM clubs WHERE club_name = ?");
    $insClub = $conn->prepare("INSERT INTO clubs (club_name, location, gender, logo_url, generations) VALUES (?, 'Cairo', 'Boys', '', '2014')");
    $updClub = $conn->prepare("UPDATE clubs SET generations = ? WHERE id = ?");
    if (!$chkClub || !$insClub || !$updClub) {
        return ['success' => false, 'error' => 'Database prepare error for clubs: ' . $conn->error];
    }
    foreach ($seed['clubs'] as $clubName) {
        $chkClub->bind_param('s', $clubName);
        $chkClub->execute();
        $row = $chkClub->get_result()->fetch_assoc();
        if (!$row) {
            $insClub->bind_param('s', $clubName);
            $insClub->execute();
        } elseif (strpos((string)$row['generations'], '2014') === false) {
            $newGens = trim((string)$row['generations']) !== '' ? ($row['generations'] . ', 2014') : '2014';
            $cid = (int)$row['id'];
            $updClub->bind_param('si', $newGens, $cid);
            $updClub->execute();
        }
    }
    $chkClub->close();
    $insClub->close();
    $updClub->close();

    // 2. Insert tournament
    $insT = $conn->prepare("INSERT INTO tournaments (name, division, birth_year, format_type, max_teams, current_teams, status, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
    if (!$insT) {
        return ['success' => false, 'error' => 'Database prepare error for tournament insert: ' . $conn->error];
    }
    $insT->bind_param(
        'ssssiiss',
        $tInfo['name'],
        $tInfo['division'],
        $tInfo['birth_year'],
        $tInfo['format_type'],
        $tInfo['max_teams'],
        $tInfo['current_teams'],
        $tInfo['status'],
        $tInfo['description']
    );
    $insT->execute();
    $tournamentId = $insT->insert_id;
    $insT->close();

    // 3. Insert rounds, groups, group_teams, standings, and matches
    $roundMap = []; // round_name => ['id' => ..., 'groups' => [group_index => group_id]]
    $insRnd = $conn->prepare("INSERT INTO tournament_rounds (tournament_id, round_name, group_count) VALUES (?, ?, ?)");
    $insGrp = $conn->prepare("INSERT INTO tournament_groups (tournament_id, round_id, group_name) VALUES (?, ?, ?)");
    $insGt = $conn->prepare("INSERT INTO group_teams (group_id, round_id, team_name, slot_index) VALUES (?, ?, ?, ?)");
    $insMatch = $conn->prepare("INSERT INTO matches (tournament_id, round_id, group_id, home_team, away_team, home_score, away_score, match_date, stage, week_number, location, match_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Cairo', ?)");
    if (!$insRnd || !$insGrp || !$insGt || !$insMatch) {
        return ['success' => false, 'error' => 'Database prepare error for tournament structure: ' . $conn->error];
    }

    foreach ($seed['rounds'] as $rnd) {
        $rName = $rnd['round_name'];
        $gCount = count($rnd['groups']);
        $insRnd->bind_param('isi', $tournamentId, $rName, $gCount);
        $insRnd->execute();
        $roundId = $insRnd->insert_id;

        $roundMap[$rName] = ['id' => $roundId, 'groups' => []];

        foreach ($rnd['groups'] as $grp) {
            $gIdx = (int)$grp['group_index'];
            $gName = $grp['group_name'];
            $insGrp->bind_param('iis', $tournamentId, $roundId, $gName);
            $insGrp->execute();
            $groupId = $insGrp->insert_id;
            $roundMap[$rName]['groups'][$gIdx] = $groupId;

            foreach ($grp['teams'] as $slotIdx => $teamName) {
                $sIdx = (int)$slotIdx;
                $insGt->bind_param('iisi', $groupId, $roundId, $teamName, $sIdx);
                $insGt->execute();
                ensureStandingRow($conn, $tournamentId, $roundId, $teamName);
            }

            foreach ($grp['matches'] as $m) {
                $insMatch->bind_param(
                    'iiissiissis',
                    $tournamentId,
                    $roundId,
                    $groupId,
                    $m['home_team'],
                    $m['away_team'],
                    $m['home_score'],
                    $m['away_score'],
                    $m['match_date'],
                    $m['stage'],
                    $m['week_number'],
                    $m['match_status']
                );
                $insMatch->execute();
            }
        }
    }

    $insRnd->close();
    $insGrp->close();
    $insGt->close();
    $insMatch->close();

    // 4. Insert qualification rules for automatic round progression
    $insRule = $conn->prepare("INSERT INTO round_qualification_rules (tournament_id, target_round_id, target_group_id, slot_index, source_round_id, source_group_id, source_rank) VALUES (?, ?, ?, ?, ?, ?, ?)");
    if (!$insRule) {
        return ['success' => false, 'error' => 'Database prepare error for qualification rules: ' . $conn->error];
    }
    foreach ($seed['qualification_rules'] as $targetRoundName => $ruleDef) {
        $srcRoundName = $ruleDef['source_round'];
        $tgtRoundId = $roundMap[$targetRoundName]['id'];
        $srcRoundId = $roundMap[$srcRoundName]['id'];

        foreach ($ruleDef['groups'] as $tgtGroupIdx => $slots) {
            $tgtGroupId = $roundMap[$targetRoundName]['groups'][$tgtGroupIdx];
            foreach ($slots as $slotIdx => $pair) {
                $srcGroupIdx = (int)$pair[0];
                $srcRank = (int)$pair[1];
                $srcGroupId = $roundMap[$srcRoundName]['groups'][$srcGroupIdx];
                $sIdx = (int)$slotIdx;
                $insRule->bind_param('iiiiiii', $tournamentId, $tgtRoundId, $tgtGroupId, $sIdx, $srcRoundId, $srcGroupId, $srcRank);
                $insRule->execute();
            }
        }
    }
    $insRule->close();

    resyncTournamentStandings($conn, $tournamentId);
    syncQualificationRounds($conn, $tournamentId);

    $conn->query("REPLACE INTO app_meta (meta_key, meta_value) VALUES ('republic_2014_imported', '1')");

    return ['success' => true, 'tournament_id' => $tournamentId, 'imported' => true];
}

function ensureRepublic2014Seeded(mysqli $conn): void {
    $metaRes = @$conn->query("SELECT meta_value FROM app_meta WHERE meta_key = 'republic_2014_imported'");
    if ($metaRes && $metaRes->num_rows > 0) {
        return;
    }
    importRepublic2014($conn, false);
}

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];
$body = ($method === 'POST' || $method === 'PUT') ? getJsonBody() : [];

switch ($action) {
    case '':
        respond([
            'success' => true,
            'status' => 'ok',
            'message' => "Challenger's API is running. Pass ?action=<name>.",
            'actions' => [
                'health',
                'dashboard',
                'clubs',
                'add_club',
                'edit_club',
                'delete_club',
                'club_profile',
                'tournaments',
                'add_tournament',
                'edit_tournament',
                'delete_tournament',
                'tournament_details',
                'create_round_groups',
                'edit_round',
                'delete_round',
                'edit_group',
                'delete_group',
                'add_team_to_group',
                'generate_round_fixtures',
                'add_match',
                'edit_match',
                'delete_match',
                'update_score',
                'resync_standings',
                'sync_qualification',
                'import_republic_2014',
                'fixtures_today',
            ],
        ]);
        break;

    case 'health':
        respond(['success' => true, 'status' => 'ok']);
        break;

    case 'dashboard':
        ensureRepublic2014Seeded($conn);
        $today = date('Y-m-d');
        $clubsCount = (int)($conn->query("SELECT COUNT(*) AS total FROM clubs")->fetch_assoc()['total'] ?? 0);
        $tournamentsCount = (int)($conn->query("SELECT COUNT(*) AS total FROM tournaments")->fetch_assoc()['total'] ?? 0);
        $fixturesCount = (int)($conn->query("SELECT COUNT(*) AS total FROM matches WHERE DATE(match_date) = '$today'")->fetch_assoc()['total'] ?? 0);
        respond([
            'success' => true,
            'clubs_count' => $clubsCount,
            'tournaments_count' => $tournamentsCount,
            'fixtures_today_count' => $fixturesCount,
            'server_date' => date('l, F j, Y'),
        ]);
        break;

    case 'clubs':
        $res = $conn->query("SELECT * FROM clubs ORDER BY club_name ASC");
        $clubs = [];
        while ($row = $res->fetch_assoc()) {
            $row['id'] = (int)$row['id'];
            $clubs[] = $row;
        }
        respond(['success' => true, 'clubs' => $clubs]);
        break;

    case 'add_club':
        $clubName = trim($body['club_name'] ?? ($_POST['club_name'] ?? ''));
        $location = trim($body['location'] ?? ($_POST['location'] ?? ''));
        $gender = trim($body['gender'] ?? ($_POST['gender'] ?? 'Boys'));
        $generations = $body['generations'] ?? ($_POST['generations'] ?? '2014');
        if (is_array($generations)) {
            $generations = implode(', ', $generations);
        }
        $generations = trim($generations) !== '' ? trim($generations) : '2014';

        if ($clubName === '') {
            respond(['success' => false, 'error' => 'Club name cannot be empty.'], 400);
        }

        $chk = $conn->prepare("SELECT id FROM clubs WHERE club_name = ?");
        $chk->bind_param('s', $clubName);
        $chk->execute();
        $chkRes = $chk->get_result();
        if ($chkRes->num_rows > 0) {
            $chk->close();
            respond(['success' => false, 'error' => 'A club with this name already exists!'], 409);
        }
        $chk->close();

        $logoPath = '';
        if (isset($_FILES['logo_file']) && $_FILES['logo_file']['error'] === 0) {
            $targetDir = 'uploads/';
            if (!is_dir($targetDir)) {
                mkdir($targetDir, 0777, true);
            }
            $ext = pathinfo($_FILES['logo_file']['name'], PATHINFO_EXTENSION);
            $safeName = time() . '_' . preg_replace('/[^a-zA-Z0-9]/', '_', $clubName) . '.' . $ext;
            $targetFile = $targetDir . $safeName;
            if (move_uploaded_file($_FILES['logo_file']['tmp_name'], $targetFile)) {
                $logoPath = $targetFile;
            }
        } elseif (!empty($body['logo_base64']) && !empty($body['logo_ext'])) {
            $targetDir = 'uploads/';
            if (!is_dir($targetDir)) {
                mkdir($targetDir, 0777, true);
            }
            $ext = preg_replace('/[^a-zA-Z0-9]/', '', $body['logo_ext']);
            $safeName = time() . '_' . preg_replace('/[^a-zA-Z0-9]/', '_', $clubName) . '.' . $ext;
            $targetFile = $targetDir . $safeName;
            $decodedImg = base64_decode($body['logo_base64'], true);
            if ($decodedImg !== false && file_put_contents($targetFile, $decodedImg) !== false) {
                $logoPath = $targetFile;
            }
        }

        $stmt = $conn->prepare("INSERT INTO clubs (club_name, location, gender, logo_url, generations) VALUES (?, ?, ?, ?, ?)");
        $stmt->bind_param('sssss', $clubName, $location, $gender, $logoPath, $generations);
        $stmt->execute();
        $newId = $stmt->insert_id;
        $stmt->close();

        respond(['success' => true, 'id' => $newId, 'message' => 'Club registered successfully!']);
        break;

    case 'edit_club':
        $clubId = (int)($body['id'] ?? $body['club_id'] ?? 0);
        $clubName = trim($body['club_name'] ?? '');
        $location = trim($body['location'] ?? '');
        $gender = trim($body['gender'] ?? 'Boys');
        $generations = $body['generations'] ?? '2014';
        if (is_array($generations)) {
            $generations = implode(', ', $generations);
        }
        $generations = trim($generations) !== '' ? trim($generations) : '2014';

        $stmt = $conn->prepare("UPDATE clubs SET club_name = ?, location = ?, gender = ?, generations = ? WHERE id = ?");
        $stmt->bind_param('ssssi', $clubName, $location, $gender, $generations, $clubId);
        $stmt->execute();
        $stmt->close();

        respond(['success' => true, 'message' => 'Club updated successfully!']);
        break;

    case 'delete_club':
        $clubId = (int)($_GET['id'] ?? $body['id'] ?? 0);
        $stmt = $conn->prepare("DELETE FROM clubs WHERE id = ?");
        $stmt->bind_param('i', $clubId);
        $stmt->execute();
        $stmt->close();
        respond(['success' => true, 'message' => 'Club deleted successfully!']);
        break;

    case 'club_profile':
        $clubId = (int)($_GET['id'] ?? 0);
        $stmt = $conn->prepare("SELECT * FROM clubs WHERE id = ?");
        $stmt->bind_param('i', $clubId);
        $stmt->execute();
        $club = $stmt->get_result()->fetch_assoc();
        $stmt->close();

        if (!$club) {
            respond(['success' => false, 'error' => 'Club not found.'], 404);
        }

        $club['id'] = (int)$club['id'];
        $clubName = trim($club['club_name']);
        $allowedGens = !empty($club['generations'])
            ? array_values(array_filter(array_map('trim', explode(',', $club['generations']))))
            : ['2014'];

        $selectedGen = $_GET['generation'] ?? $allowedGens[0];
        if (!in_array($selectedGen, $allowedGens, true)) {
            $selectedGen = $allowedGens[0];
        }
        $selectedDivision = $_GET['division'] ?? 'Boys';
        if (!in_array($selectedDivision, ['Boys', 'Girls'], true)) {
            $selectedDivision = 'Boys';
        }

        $clubLogos = [];
        $cRes = $conn->query("SELECT club_name, logo_url FROM clubs");
        while ($cRow = $cRes->fetch_assoc()) {
            if (!empty($cRow['logo_url'])) {
                $clubLogos[trim($cRow['club_name'])] = $cRow['logo_url'];
            }
        }

        $tStmt = $conn->prepare("SELECT id FROM tournaments WHERE birth_year = ? AND (division = ? OR division = 'Boys & Girls')");
        $tStmt->bind_param('ss', $selectedGen, $selectedDivision);
        $tStmt->execute();
        $tRes = $tStmt->get_result();
        $matchingIds = [];
        while ($tRow = $tRes->fetch_assoc()) {
            $matchingIds[] = (int)$tRow['id'];
        }
        $tStmt->close();

        $standings = [];
        $matches = [];
        if (!empty($matchingIds)) {
            $idsSql = implode(',', $matchingIds);
            $escapedClub = $conn->real_escape_string($clubName);

            $groupTeams = [$clubName];
            $mQuery = $conn->query("SELECT home_team, away_team FROM matches WHERE tournament_id IN ($idsSql) AND (home_team = '$escapedClub' OR away_team = '$escapedClub')");
            if ($mQuery) {
                while ($mRow = $mQuery->fetch_assoc()) {
                    $h = trim($mRow['home_team']);
                    $a = trim($mRow['away_team']);
                    if (!in_array($h, $groupTeams, true)) $groupTeams[] = $h;
                    if (!in_array($a, $groupTeams, true)) $groupTeams[] = $a;
                }
            }

            $escapedTeams = array_map(fn($t) => "'" . $conn->real_escape_string($t) . "'", $groupTeams);
            $teamsSql = implode(',', $escapedTeams);

            $sRes = $conn->query("SELECT team_name, MAX(tournament_id) AS tournament_id, SUM(played) AS played, SUM(won) AS won, SUM(drawn) AS drawn, SUM(lost) AS lost, SUM(goals_for) AS goals_for, SUM(goals_against) AS goals_against, SUM(points) AS points FROM standings WHERE tournament_id IN ($idsSql) AND team_name IN ($teamsSql) GROUP BY team_name ORDER BY points DESC, (goals_for - goals_against) DESC");
            if ($sRes) {
                while ($s = $sRes->fetch_assoc()) {
                    $tName = trim($s['team_name'] ?? '');
                    $s['id'] = 0;
                    $s['tournament_id'] = (int)$s['tournament_id'];
                    $s['played'] = (int)$s['played'];
                    $s['won'] = (int)$s['won'];
                    $s['drawn'] = (int)$s['drawn'];
                    $s['lost'] = (int)$s['lost'];
                    $s['goals_for'] = (int)$s['goals_for'];
                    $s['goals_against'] = (int)$s['goals_against'];
                    $s['points'] = (int)$s['points'];
                    $s['logo_url'] = $clubLogos[$tName] ?? '';
                    $standings[] = $s;
                }
            }

            $mRes = $conn->query("SELECT * FROM matches WHERE tournament_id IN ($idsSql) AND (home_team = '$escapedClub' OR away_team = '$escapedClub') ORDER BY match_date DESC");
            if ($mRes) {
                while ($m = $mRes->fetch_assoc()) {
                    $h = trim($m['home_team'] ?? '');
                    $a = trim($m['away_team'] ?? '');
                    $m['id'] = (int)$m['id'];
                    $m['tournament_id'] = (int)$m['tournament_id'];
                    $m['home_score'] = (int)$m['home_score'];
                    $m['away_score'] = (int)$m['away_score'];
                    $m['home_logo'] = $clubLogos[$h] ?? '';
                    $m['away_logo'] = $clubLogos[$a] ?? '';
                    $matches[] = $m;
                }
            }
        }

        respond([
            'success' => true,
            'club' => $club,
            'allowed_generations' => $allowedGens,
            'selected_generation' => $selectedGen,
            'selected_division' => $selectedDivision,
            'standings' => $standings,
            'matches' => $matches,
        ]);
        break;

    case 'tournaments':
        ensureRepublic2014Seeded($conn);
        $division = $_GET['division'] ?? '';
        $search = trim($_GET['search'] ?? '');
        $sql = "SELECT * FROM tournaments WHERE 1=1";
        $params = [];
        $types = '';
        if ($division !== '') {
            $sql .= " AND division = ?";
            $params[] = $division;
            $types .= 's';
        }
        if ($search !== '') {
            $sql .= " AND (name LIKE ? OR birth_year LIKE ? OR format_type LIKE ?)";
            $like = "%$search%";
            $params[] = $like;
            $params[] = $like;
            $params[] = $like;
            $types .= 'sss';
        }
        $sql .= " ORDER BY id DESC";

        $stmt = $conn->prepare($sql);
        if (!empty($params)) {
            $stmt->bind_param($types, ...$params);
        }
        $stmt->execute();
        $res = $stmt->get_result();
        $list = [];
        while ($row = $res->fetch_assoc()) {
            $tId = (int)$row['id'];
            $row['id'] = $tId;
            $row['max_teams'] = (int)$row['max_teams'];

            // Query actual distinct joined teams across groups, standings, and matches
            $actRes = $conn->query("
                SELECT COUNT(DISTINCT team_name) AS actual_count FROM (
                    SELECT gt.team_name FROM group_teams gt
                    JOIN tournament_groups tg ON gt.group_id = tg.id
                    WHERE tg.tournament_id = $tId
                    UNION
                    SELECT team_name FROM standings WHERE tournament_id = $tId
                    UNION
                    SELECT home_team AS team_name FROM matches WHERE tournament_id = $tId
                    UNION
                    SELECT away_team AS team_name FROM matches WHERE tournament_id = $tId
                ) AS all_t WHERE team_name IS NOT NULL AND TRIM(team_name) != ''
            ");
            $actRow = $actRes ? $actRes->fetch_assoc() : null;
            $actualCount = (int)($actRow['actual_count'] ?? 0);
            $row['actual_teams'] = $actualCount;
            $row['current_teams'] = max($actualCount, (int)$row['current_teams']);

            $list[] = $row;
        }
        $stmt->close();
        respond(['success' => true, 'tournaments' => $list]);
        break;

    case 'add_tournament':
        $name = trim($body['name'] ?? '');
        $division = trim($body['division'] ?? 'Boys');
        $birthYear = trim($body['birth_year'] ?? '2014');
        $formatType = trim($body['format_type'] ?? 'Group Stage & Knockouts');
        $maxTeams = (int)($body['max_teams'] ?? 8);
        $description = trim($body['description'] ?? '');

        $stmt = $conn->prepare("INSERT INTO tournaments (name, division, birth_year, format_type, max_teams, current_teams, status, description) VALUES (?, ?, ?, ?, ?, 0, 'Active', ?)");
        $stmt->bind_param('ssssis', $name, $division, $birthYear, $formatType, $maxTeams, $description);
        $stmt->execute();
        $newId = $stmt->insert_id;
        $stmt->close();

        respond(['success' => true, 'id' => $newId, 'message' => 'Tournament created successfully!']);
        break;

    case 'edit_tournament':
        $id = (int)($body['id'] ?? $body['tournament_id'] ?? 0);
        $name = trim($body['name'] ?? '');
        $division = trim($body['division'] ?? 'Boys');
        $birthYear = trim($body['birth_year'] ?? '2014');
        $formatType = trim($body['format_type'] ?? 'Group Stage & Knockouts');
        $maxTeams = (int)($body['max_teams'] ?? 8);
        $status = trim($body['status'] ?? 'Active');
        $description = trim($body['description'] ?? '');

        $stmt = $conn->prepare("UPDATE tournaments SET name = ?, division = ?, birth_year = ?, format_type = ?, max_teams = ?, status = ?, description = ? WHERE id = ?");
        $stmt->bind_param('ssssissi', $name, $division, $birthYear, $formatType, $maxTeams, $status, $description, $id);
        $stmt->execute();
        $stmt->close();

        respond(['success' => true, 'message' => 'Tournament updated successfully!']);
        break;

    case 'delete_tournament':
        $id = (int)($_GET['id'] ?? $body['id'] ?? 0);
        $stmt = $conn->prepare("DELETE FROM tournaments WHERE id = ?");
        $stmt->bind_param('i', $id);
        $stmt->execute();
        $stmt->close();
        respond(['success' => true, 'message' => 'Tournament deleted successfully!']);
        break;

    case 'tournament_details':
        $tournamentId = (int)($_GET['id'] ?? 0);
        $tStmt = $conn->prepare("SELECT * FROM tournaments WHERE id = ?");
        $tStmt->bind_param('i', $tournamentId);
        $tStmt->execute();
        $tournament = $tStmt->get_result()->fetch_assoc();
        $tStmt->close();

        if (!$tournament) {
            respond(['success' => false, 'error' => 'Tournament not found.'], 404);
        }
        $tournament['id'] = (int)$tournament['id'];
        $tournament['max_teams'] = (int)$tournament['max_teams'];

        // Compute actual distinct joined teams in this tournament
        $actRes = $conn->query("
            SELECT COUNT(DISTINCT team_name) AS actual_count FROM (
                SELECT gt.team_name FROM group_teams gt
                JOIN tournament_groups tg ON gt.group_id = tg.id
                WHERE tg.tournament_id = $tournamentId
                UNION
                SELECT team_name FROM standings WHERE tournament_id = $tournamentId
                UNION
                SELECT home_team AS team_name FROM matches WHERE tournament_id = $tournamentId
                UNION
                SELECT away_team AS team_name FROM matches WHERE tournament_id = $tournamentId
            ) AS all_t WHERE team_name IS NOT NULL AND TRIM(team_name) != ''
        ");
        $actRow = $actRes ? $actRes->fetch_assoc() : null;
        $actualCount = (int)($actRow['actual_count'] ?? 0);
        $tournament['actual_teams'] = $actualCount;
        $tournament['current_teams'] = max($actualCount, (int)$tournament['current_teams']);

        $rounds = [];
        $rRes = $conn->query("SELECT * FROM tournament_rounds WHERE tournament_id = $tournamentId ORDER BY id ASC");
        $assignedClubsInTournament = [];
        while ($rnd = $rRes->fetch_assoc()) {
            $rid = (int)$rnd['id'];
            $rnd['id'] = $rid;
            $rnd['tournament_id'] = (int)$rnd['tournament_id'];
            $rnd['group_count'] = (int)$rnd['group_count'];
            $rnd['max_teams_per_group'] = isset($rnd['max_teams_per_group']) ? (int)$rnd['max_teams_per_group'] : 6;
            $rnd['qualified_count'] = isset($rnd['qualified_count']) ? (int)$rnd['qualified_count'] : 2;
            $autoChk = $conn->query("SELECT 1 FROM round_qualification_rules WHERE tournament_id = $tournamentId AND target_round_id = $rid LIMIT 1");
            $rnd['has_auto_rules'] = ($autoChk && $autoChk->num_rows > 0);
            $rnd['groups'] = [];

            $hasRoundStandings = false;
            $rsChk = $conn->query("SELECT 1 FROM standings WHERE tournament_id = $tournamentId AND round_id = $rid LIMIT 1");
            if ($rsChk && $rsChk->num_rows > 0) {
                $hasRoundStandings = true;
            }
            $standJoinRound = $hasRoundStandings ? $rid : 0;

            $gRes = $conn->query("SELECT * FROM tournament_groups WHERE round_id = $rid ORDER BY id ASC");
            while ($grp = $gRes->fetch_assoc()) {
                $gid = (int)$grp['id'];
                $grp['id'] = $gid;
                $grp['tournament_id'] = (int)$grp['tournament_id'];
                $grp['round_id'] = (int)$grp['round_id'];
                $grp['max_teams'] = isset($grp['max_teams']) ? (int)$grp['max_teams'] : $rnd['max_teams_per_group'];
                $grp['qualified_count'] = isset($grp['qualified_count']) ? (int)$grp['qualified_count'] : $rnd['qualified_count'];
                $grp['teams'] = [];

                // Recalculate group stats directly from matches played in this group or round
                $tmRes = $conn->query(
                    "SELECT gt.team_name, c.logo_url, c.location,
                            COALESCE(s.played, 0) AS played, COALESCE(s.won, 0) AS won,
                            COALESCE(s.drawn, 0) AS drawn, COALESCE(s.lost, 0) AS lost,
                            COALESCE(s.goals_for, 0) AS goals_for, COALESCE(s.goals_against, 0) AS goals_against,
                            COALESCE(s.points, 0) AS points
                     FROM group_teams gt
                     LEFT JOIN clubs c ON gt.team_name = c.club_name
                     LEFT JOIN standings s ON gt.team_name = s.team_name AND s.tournament_id = $tournamentId AND s.round_id = $standJoinRound
                     WHERE gt.group_id = $gid"
                );
                
                $groupTeamsList = [];
                while ($tm = $tmRes->fetch_assoc()) {
                    $tName = trim($tm['team_name']);
                    // Calculate exact stats from matches in this group
                    $mStats = $conn->query(
                        "SELECT 
                            SUM(CASE WHEN match_status = 'Finished' AND (home_team = '$tName' OR away_team = '$tName') THEN 1 ELSE 0 END) AS played,
                            SUM(CASE WHEN match_status = 'Finished' AND ((home_team = '$tName' AND home_score > away_score) OR (away_team = '$tName' AND away_score > home_score)) THEN 1 ELSE 0 END) AS won,
                            SUM(CASE WHEN match_status = 'Finished' AND (home_team = '$tName' OR away_team = '$tName') AND home_score = away_score THEN 1 ELSE 0 END) AS drawn,
                            SUM(CASE WHEN match_status = 'Finished' AND ((home_team = '$tName' AND home_score < away_score) OR (away_team = '$tName' AND away_score < home_score)) THEN 1 ELSE 0 END) AS lost,
                            SUM(CASE WHEN match_status = 'Finished' AND home_team = '$tName' THEN home_score WHEN match_status = 'Finished' AND away_team = '$tName' THEN away_score ELSE 0 END) AS goals_for,
                            SUM(CASE WHEN match_status = 'Finished' AND home_team = '$tName' THEN away_score WHEN match_status = 'Finished' AND away_team = '$tName' THEN home_score ELSE 0 END) AS goals_against
                         FROM matches 
                         WHERE tournament_id = $tournamentId 
                           AND (group_id = $gid OR (home_team IN (SELECT team_name FROM group_teams WHERE group_id = $gid) AND away_team IN (SELECT team_name FROM group_teams WHERE group_id = $gid)))"
                    );
                    $ms = $mStats ? $mStats->fetch_assoc() : null;
                    $p = (int)($ms['played'] ?? 0);
                    $w = (int)($ms['won'] ?? 0);
                    $dr = (int)($ms['drawn'] ?? 0);
                    $l = (int)($ms['lost'] ?? 0);
                    $gf = (int)($ms['goals_for'] ?? 0);
                    $ga = (int)($ms['goals_against'] ?? 0);
                    
                    // If matches exist in this group, use exact match stats; otherwise fallback to standings table
                    if ($p > 0) {
                        $pts = ($w * 3) + ($dr * 2) + ($l * 1);
                        $tm['played'] = $p;
                        $tm['won'] = $w;
                        $tm['drawn'] = $dr;
                        $tm['lost'] = $l;
                        $tm['goals_for'] = $gf;
                        $tm['goals_against'] = $ga;
                        $tm['points'] = $pts;
                    } else {
                        $tm['played'] = (int)$tm['played'];
                        $tm['won'] = (int)$tm['won'];
                        $tm['drawn'] = (int)$tm['drawn'];
                        $tm['lost'] = (int)$tm['lost'];
                        $tm['goals_for'] = (int)$tm['goals_for'];
                        $tm['goals_against'] = (int)$tm['goals_against'];
                        $tm['points'] = (int)$tm['points'];
                    }
                    $tm['logo_url'] = $tm['logo_url'] ?? '';
                    $tm['location'] = $tm['location'] ?? 'Home Ground';
                    $groupTeamsList[] = $tm;
                    $assignedClubsInTournament[$tName] = true;
                }

                // Sort group teams by Egyptian league rules: Points DESC, Goal Diff DESC, Goals For DESC, Won DESC
                usort($groupTeamsList, function($a, $b) {
                    $ptsDiff = $b['points'] - $a['points'];
                    if ($ptsDiff !== 0) return $ptsDiff;
                    $gdA = $a['goals_for'] - $a['goals_against'];
                    $gdB = $b['goals_for'] - $b['goals_against'];
                    $gdDiff = $gdB - $gdA;
                    if ($gdDiff !== 0) return $gdDiff;
                    $gfDiff = $b['goals_for'] - $a['goals_for'];
                    if ($gfDiff !== 0) return $gfDiff;
                    return $b['won'] - $a['won'];
                });

                $grp['teams'] = $groupTeamsList;
                $rnd['groups'][] = $grp;
            }
            $rounds[] = $rnd;
        }

        $matches = [];
        $mRes = $conn->query(
            "SELECT m.*, c_home.logo_url AS home_logo, c_away.logo_url AS away_logo
             FROM matches m
             LEFT JOIN clubs c_home ON m.home_team = c_home.club_name
             LEFT JOIN clubs c_away ON m.away_team = c_away.club_name
             WHERE m.tournament_id = $tournamentId
             ORDER BY COALESCE(m.week_number, 1) ASC, m.match_date ASC"
        );
        while ($m = $mRes->fetch_assoc()) {
            $m['id'] = (int)$m['id'];
            $m['tournament_id'] = (int)$m['tournament_id'];
            $m['week_number'] = isset($m['week_number']) ? (int)$m['week_number'] : 1;
            $m['home_score'] = (int)$m['home_score'];
            $m['away_score'] = (int)$m['away_score'];
            $m['home_logo'] = $m['home_logo'] ?? '';
            $m['away_logo'] = $m['away_logo'] ?? '';
            $matches[] = $m;
        }

        $gen = $conn->real_escape_string($tournament['birth_year']);
        $div = $conn->real_escape_string($tournament['division']);
        $availClubs = [];
        $cRes = $conn->query("SELECT * FROM clubs WHERE generations LIKE '%$gen%' AND (gender LIKE '%$div%' OR gender = 'Boys & Girls') ORDER BY club_name ASC");
        while ($c = $cRes->fetch_assoc()) {
            $c['id'] = (int)$c['id'];
            $cName = trim($c['club_name']);
            // If team already assigned to this tournament/competition, mark or filter
            $c['already_assigned'] = isset($assignedClubsInTournament[$cName]);
            $availClubs[] = $c;
        }

        respond([
            'success' => true,
            'tournament' => $tournament,
            'rounds' => $rounds,
            'matches' => $matches,
            'available_clubs' => $availClubs,
            'assigned_clubs' => array_keys($assignedClubsInTournament),
        ]);
        break;

    case 'create_round_groups':
        $tournamentId = (int)($body['tournament_id'] ?? 0);
        $roundName = trim($body['round_name'] ?? '');
        $groupCount = (int)($body['group_count'] ?? 0);
        $teamsPerGroup = (int)($body['teams_per_group'] ?? $body['max_teams_per_group'] ?? 6);
        $qualifiedCount = (int)($body['qualified_count'] ?? 2);
        if ($teamsPerGroup <= 0) $teamsPerGroup = 6;
        if ($qualifiedCount <= 0) $qualifiedCount = 2;

        if ($tournamentId <= 0 || $roundName === '' || $groupCount <= 0) {
            respond(['success' => false, 'error' => 'Invalid round parameters.'], 400);
        }

        $stmt = $conn->prepare("INSERT INTO tournament_rounds (tournament_id, round_name, group_count, max_teams_per_group, qualified_count) VALUES (?, ?, ?, ?, ?)");
        $stmt->bind_param('isiii', $tournamentId, $roundName, $groupCount, $teamsPerGroup, $qualifiedCount);
        $stmt->execute();
        $roundId = $stmt->insert_id;
        $stmt->close();

        $gStmt = $conn->prepare("INSERT INTO tournament_groups (tournament_id, round_id, group_name, max_teams, qualified_count) VALUES (?, ?, ?, ?, ?)");
        for ($i = 1; $i <= $groupCount; $i++) {
            $label = ($groupCount <= 26) ? ('Group ' . chr(64 + $i)) : ("Group $i");
            $gStmt->bind_param('iisii', $tournamentId, $roundId, $label, $teamsPerGroup, $qualifiedCount);
            $gStmt->execute();
        }
        $gStmt->close();

        respond(['success' => true, 'round_id' => $roundId, 'message' => "Round '$roundName' created with $groupCount groups ($teamsPerGroup teams/grp, $qualifiedCount qualify)!"]);
        break;

    case 'edit_round':
        $roundId = (int)($body['round_id'] ?? 0);
        $roundName = trim($body['round_name'] ?? '');
        $qualifiedCount = (int)($body['qualified_count'] ?? 2);
        if ($qualifiedCount <= 0) $qualifiedCount = 2;

        $stmt = $conn->prepare("UPDATE tournament_rounds SET round_name = ?, qualified_count = ? WHERE id = ?");
        $stmt->bind_param('sii', $roundName, $qualifiedCount, $roundId);
        $stmt->execute();
        $stmt->close();

        // Also update groups within this round if requested
        $conn->query("UPDATE tournament_groups SET qualified_count = $qualifiedCount WHERE round_id = $roundId");

        respond(['success' => true, 'message' => 'Round updated successfully!']);
        break;

    case 'delete_round':
        $roundId = (int)($_GET['round_id'] ?? $body['round_id'] ?? 0);
        $conn->query("DELETE FROM group_teams WHERE group_id IN (SELECT id FROM tournament_groups WHERE round_id = $roundId)");
        $conn->query("DELETE FROM tournament_groups WHERE round_id = $roundId");
        $conn->query("DELETE FROM tournament_rounds WHERE id = $roundId");
        respond(['success' => true, 'message' => 'Round deleted successfully!']);
        break;

    case 'edit_group':
        $groupId = (int)($body['group_id'] ?? 0);
        $groupName = trim($body['group_name'] ?? '');
        $maxTeams = (int)($body['max_teams'] ?? 6);
        $qualifiedCount = (int)($body['qualified_count'] ?? 2);
        if ($maxTeams <= 0) $maxTeams = 6;
        if ($qualifiedCount <= 0) $qualifiedCount = 2;

        $stmt = $conn->prepare("UPDATE tournament_groups SET group_name = ?, max_teams = ?, qualified_count = ? WHERE id = ?");
        $stmt->bind_param('siii', $groupName, $maxTeams, $qualifiedCount, $groupId);
        $stmt->execute();
        $stmt->close();
        respond(['success' => true, 'message' => 'Group updated successfully!']);
        break;

    case 'delete_group':
        $groupId = (int)($_GET['group_id'] ?? $body['group_id'] ?? 0);
        $conn->query("DELETE FROM group_teams WHERE group_id = $groupId");
        $conn->query("DELETE FROM tournament_groups WHERE id = $groupId");
        respond(['success' => true, 'message' => 'Group deleted successfully!']);
        break;

    case 'add_team_to_group':
        $tournamentId = (int)($body['tournament_id'] ?? 0);
        $groupId = (int)($body['group_id'] ?? 0);
        
        // Support single team_name or array of team_names
        $teamNames = [];
        if (!empty($body['team_names']) && is_array($body['team_names'])) {
            $teamNames = array_map('trim', $body['team_names']);
        } elseif (!empty($body['team_name'])) {
            $teamNames = [trim($body['team_name'])];
        }

        $teamNames = array_values(array_filter($teamNames));
        if (empty($teamNames)) {
            respond(['success' => false, 'error' => 'No team names provided.'], 400);
        }

        $gInfo = $conn->query("SELECT round_id, tournament_id, max_teams FROM tournament_groups WHERE id = $groupId")->fetch_assoc();
        if (!$gInfo) {
            respond(['success' => false, 'error' => 'Group not found.'], 404);
        }
        $roundId = (int)$gInfo['round_id'];
        $maxTeams = isset($gInfo['max_teams']) ? (int)$gInfo['max_teams'] : 6;
        if ($tournamentId <= 0) {
            $tournamentId = (int)$gInfo['tournament_id'];
        }

        // Check current count and capacity
        $cntRes = $conn->query("SELECT COUNT(*) AS c FROM group_teams WHERE group_id = $groupId");
        $currCount = $cntRes ? (int)$cntRes->fetch_assoc()['c'] : 0;
        if ($maxTeams > 0 && ($currCount + count($teamNames)) > $maxTeams) {
            $avail = max(0, $maxTeams - $currCount);
            respond(['success' => false, 'error' => "Cannot add " . count($teamNames) . " teams! Group capacity is $maxTeams (only $avail slots available)."], 409);
        }

        $added = 0;
        $ins = $conn->prepare("INSERT INTO group_teams (group_id, round_id, team_name) VALUES (?, ?, ?)");
        $chk = $conn->prepare(
            "SELECT gt.id FROM group_teams gt
             JOIN tournament_groups tg ON gt.group_id = tg.id
             WHERE tg.tournament_id = ? AND gt.team_name = ?"
        );

        foreach ($teamNames as $teamName) {
            $chk->bind_param('is', $tournamentId, $teamName);
            $chk->execute();
            if ($chk->get_result()->num_rows > 0) {
                continue; // Skip already assigned
            }

            $ins->bind_param('iis', $groupId, $roundId, $teamName);
            if ($ins->execute()) {
                ensureStandingRow($conn, $tournamentId, $roundId, $teamName);
                $added++;
            }
        }
        $ins->close();
        $chk->close();

        respond(['success' => true, 'added' => $added, 'message' => "$added teams added to group successfully!"]);
        break;

    case 'generate_round_fixtures':
        $tournamentId = (int)($body['tournament_id'] ?? $_GET['tournament_id'] ?? 0);
        $roundId = (int)($body['round_id'] ?? $_GET['round_id'] ?? 0);
        $startWeek = max(1, (int)($body['start_week'] ?? $_GET['start_week'] ?? 1));
        $startDateStr = trim($body['start_date'] ?? $_GET['start_date'] ?? date('Y-m-d', strtotime('+1 day')));
        $baseTs = strtotime($startDateStr . ' 16:00:00');
        if ($baseTs === false) {
            $baseTs = strtotime('+1 day 16:00:00');
        }

        $rRow = $conn->query("SELECT round_name, tournament_id FROM tournament_rounds WHERE id = $roundId")->fetch_assoc();
        if (!$rRow) {
            respond(['success' => false, 'error' => 'Round not found.'], 404);
        }
        $roundName = $rRow['round_name'] ?? 'Round';
        if ($tournamentId <= 0) {
            $tournamentId = (int)$rRow['tournament_id'];
        }

        $groupsRes = $conn->query("SELECT * FROM tournament_groups WHERE round_id = $roundId");
        $created = 0;

        $mIns = $conn->prepare("INSERT INTO matches (tournament_id, round_id, group_id, home_team, away_team, match_date, stage, week_number, location, match_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Scheduled')");
        while ($gr = $groupsRes->fetch_assoc()) {
            $gid = (int)$gr['id'];
            $gname = $gr['group_name'];

            $tRes = $conn->query("SELECT gt.team_name, c.location FROM group_teams gt LEFT JOIN clubs c ON gt.team_name = c.club_name WHERE gt.group_id = $gid");
            $teams = [];
            while ($tr = $tRes->fetch_assoc()) {
                $teams[] = $tr;
            }
            $count = count($teams);
            if ($count < 2) {
                continue;
            }

            // Round-robin Circle Method so each team plays once per week across Home (Leg 1) and Away (Leg 2)
            $pool = $teams;
            if (count($pool) % 2 !== 0) {
                $pool[] = null; // Bye slot for odd team count
            }
            $m = count($pool);
            $weeksPerLeg = $m - 1;
            $rotating = array_slice($pool, 1);

            for ($w = 0; $w < $weeksPerLeg; $w++) {
                $roundOrder = array_merge([$pool[0]], $rotating);
                for ($i = 0; $i < $m / 2; $i++) {
                    $t1 = $roundOrder[$i];
                    $t2 = $roundOrder[$m - 1 - $i];
                    if ($t1 === null || $t2 === null) {
                        continue;
                    }

                    $leg1Home = ($i === 0 && $w % 2 === 1) ? $t2 : $t1;
                    $leg1Away = ($i === 0 && $w % 2 === 1) ? $t1 : $t2;

                    // Leg 1 (Home)
                    $week1 = $startWeek + $w;
                    $h1 = $leg1Home['team_name'];
                    $a1 = $leg1Away['team_name'];
                    $loc1 = $leg1Home['location'] ?? 'Home Ground';
                    $stage1 = "$roundName - $gname - Week $week1 (Leg 1)";
                    $date1 = date('Y-m-d H:i:s', $baseTs + ($w * 7 * 86400));
                    $mIns->bind_param('iiissssis', $tournamentId, $roundId, $gid, $h1, $a1, $date1, $stage1, $week1, $loc1);
                    $mIns->execute();
                    $created++;

                    // Leg 2 (Away / Reverse)
                    $week2 = $startWeek + $weeksPerLeg + $w;
                    $h2 = $leg1Away['team_name'];
                    $a2 = $leg1Home['team_name'];
                    $loc2 = $leg1Away['location'] ?? 'Home Ground';
                    $stage2 = "$roundName - $gname - Week $week2 (Leg 2)";
                    $date2 = date('Y-m-d H:i:s', $baseTs + (($weeksPerLeg + $w) * 7 * 86400));
                    $mIns->bind_param('iiissssis', $tournamentId, $roundId, $gid, $h2, $a2, $date2, $stage2, $week2, $loc2);
                    $mIns->execute();
                    $created++;
                }

                // Rotate clockwise
                $last = array_pop($rotating);
                array_unshift($rotating, $last);
            }
        }
        $mIns->close();

        respond(['success' => true, 'created' => $created, 'message' => "Generated $created weekly fixtures!"]);
        break;

    case 'add_match':
        $tournamentId = (int)($body['tournament_id'] ?? 0);
        $roundId = (int)($body['round_id'] ?? 0);
        $groupId = (int)($body['group_id'] ?? 0);
        if ($groupId > 0 && $roundId <= 0) {
            $grRow = $conn->query("SELECT round_id FROM tournament_groups WHERE id = $groupId")->fetch_assoc();
            $roundId = (int)($grRow['round_id'] ?? 0);
        }
        $homeTeam = trim($body['home_team'] ?? '');
        $awayTeam = trim($body['away_team'] ?? '');
        $matchDate = str_replace('T', ' ', trim($body['match_date'] ?? date('Y-m-d H:i:s')));
        $stage = trim($body['stage'] ?? '');
        $weekNumber = max(1, (int)($body['week_number'] ?? 1));
        $location = trim($body['location'] ?? 'Home Ground');

        $stmt = $conn->prepare("INSERT INTO matches (tournament_id, round_id, group_id, home_team, away_team, match_date, stage, week_number, location, match_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Scheduled')");
        $stmt->bind_param('iiissssis', $tournamentId, $roundId, $groupId, $homeTeam, $awayTeam, $matchDate, $stage, $weekNumber, $location);
        $stmt->execute();
        $newId = $stmt->insert_id;
        $stmt->close();
        respond(['success' => true, 'id' => $newId, 'message' => 'Match fixture scheduled successfully!']);
        break;

    case 'edit_match':
        $matchId = (int)($body['match_id'] ?? $body['id'] ?? 0);
        $homeTeam = trim($body['home_team'] ?? '');
        $awayTeam = trim($body['away_team'] ?? '');
        $matchDate = str_replace('T', ' ', trim($body['match_date'] ?? ''));
        $stage = trim($body['stage'] ?? '');
        $weekNumber = max(1, (int)($body['week_number'] ?? 1));
        $location = trim($body['location'] ?? '');

        $stmt = $conn->prepare("UPDATE matches SET home_team = ?, away_team = ?, match_date = ?, stage = ?, week_number = ?, location = ? WHERE id = ?");
        $stmt->bind_param('ssssisi', $homeTeam, $awayTeam, $matchDate, $stage, $weekNumber, $location, $matchId);
        $stmt->execute();
        $stmt->close();
        respond(['success' => true, 'message' => 'Match fixture updated successfully!']);
        break;

    case 'delete_match':
        $matchId = (int)($_GET['match_id'] ?? $_GET['id'] ?? $body['match_id'] ?? 0);
        $mRes = $conn->query("SELECT * FROM matches WHERE id = $matchId");
        $matchData = $mRes ? $mRes->fetch_assoc() : null;
        if ($matchData && $matchData['match_status'] === 'Finished') {
            adjustStandingsForMatch(
                $conn,
                (int)$matchData['tournament_id'],
                (int)($matchData['round_id'] ?? 0),
                $matchData['home_team'],
                $matchData['away_team'],
                (int)$matchData['home_score'],
                (int)$matchData['away_score'],
                -1
            );
        }
        $conn->query("DELETE FROM matches WHERE id = $matchId");
        if ($matchData) {
            syncQualificationRounds($conn, (int)$matchData['tournament_id']);
        }
        respond(['success' => true, 'message' => 'Match deleted successfully!']);
        break;

    case 'update_score':
        $matchId = (int)($body['match_id'] ?? $body['id'] ?? 0);
        $homeScore = (int)($body['home_score'] ?? 0);
        $awayScore = (int)($body['away_score'] ?? 0);
        $status = trim($body['match_status'] ?? 'Scheduled');

        $mRes = $conn->query("SELECT * FROM matches WHERE id = $matchId");
        $matchData = $mRes ? $mRes->fetch_assoc() : null;
        if (!$matchData) {
            respond(['success' => false, 'error' => 'Match not found.'], 404);
        }

        $tournamentId = (int)$matchData['tournament_id'];
        $roundId = (int)($matchData['round_id'] ?? 0);
        if ($matchData['match_status'] === 'Finished') {
            adjustStandingsForMatch(
                $conn,
                $tournamentId,
                $roundId,
                $matchData['home_team'],
                $matchData['away_team'],
                (int)$matchData['home_score'],
                (int)$matchData['away_score'],
                -1
            );
        }

        $stmt = $conn->prepare("UPDATE matches SET home_score = ?, away_score = ?, match_status = ? WHERE id = ?");
        $stmt->bind_param('iisi', $homeScore, $awayScore, $status, $matchId);
        $stmt->execute();
        $stmt->close();

        if ($status === 'Finished') {
            adjustStandingsForMatch(
                $conn,
                $tournamentId,
                $roundId,
                $matchData['home_team'],
                $matchData['away_team'],
                $homeScore,
                $awayScore,
                1
            );
        }

        $autoUpdated = syncQualificationRounds($conn, $tournamentId);
        respond([
            'success' => true,
            'auto_updated_slots' => $autoUpdated,
            'message' => 'Match score, standings & qualified rounds updated!',
        ]);
        break;

    case 'resync_standings':
        $tournamentId = (int)($_GET['tournament_id'] ?? $body['tournament_id'] ?? 0);
        resyncTournamentStandings($conn, $tournamentId);
        $autoUpdated = syncQualificationRounds($conn, $tournamentId);
        respond([
            'success' => true,
            'auto_updated_slots' => $autoUpdated,
            'message' => 'Standings & qualified rounds recalculated successfully!',
        ]);
        break;

    case 'sync_qualification':
        $tournamentId = (int)($_GET['tournament_id'] ?? $body['tournament_id'] ?? 0);
        $autoUpdated = syncQualificationRounds($conn, $tournamentId);
        respond([
            'success' => true,
            'auto_updated_slots' => $autoUpdated,
            'message' => "Qualification rounds synced ($autoUpdated slots updated).",
        ]);
        break;

    case 'import_republic_2014':
        $force = (bool)($_GET['force'] ?? $body['force'] ?? true);
        $result = importRepublic2014($conn, $force);
        if (empty($result['success'])) {
            respond($result, 500);
        }
        respond($result);
        break;

    case 'fixtures_today':
        $today = $_GET['date'] ?? date('Y-m-d');
        $stmt = $conn->prepare(
            "SELECT m.*, t.name AS tournament_name,
                    c_home.logo_url AS home_logo, c_away.logo_url AS away_logo
             FROM matches m
             JOIN tournaments t ON m.tournament_id = t.id
             LEFT JOIN clubs c_home ON m.home_team = c_home.club_name
             LEFT JOIN clubs c_away ON m.away_team = c_away.club_name
             WHERE DATE(m.match_date) = ?
             ORDER BY m.match_date ASC"
        );
        $stmt->bind_param('s', $today);
        $stmt->execute();
        $res = $stmt->get_result();
        $fixtures = [];
        while ($row = $res->fetch_assoc()) {
            $row['id'] = (int)$row['id'];
            $row['tournament_id'] = (int)$row['tournament_id'];
            $row['home_score'] = (int)$row['home_score'];
            $row['away_score'] = (int)$row['away_score'];
            $row['home_logo'] = $row['home_logo'] ?? '';
            $row['away_logo'] = $row['away_logo'] ?? '';

            // Find last previous finished match between these two teams
            $hTeam = $row['home_team'];
            $aTeam = $row['away_team'];
            $mId = $row['id'];
            $h2hStmt = $conn->prepare(
                "SELECT m2.id, m2.home_team, m2.away_team, m2.home_score, m2.away_score, m2.match_date, t2.name AS tournament_name
                 FROM matches m2
                 LEFT JOIN tournaments t2 ON m2.tournament_id = t2.id
                 WHERE m2.match_status = 'Finished' AND m2.id != ?
                   AND ((m2.home_team = ? AND m2.away_team = ?) OR (m2.home_team = ? AND m2.away_team = ?))
                 ORDER BY m2.match_date DESC LIMIT 1"
            );
            $h2h = null;
            if ($h2hStmt) {
                $h2hStmt->bind_param('issss', $mId, $hTeam, $aTeam, $aTeam, $hTeam);
                $h2hStmt->execute();
                $h2hRow = $h2hStmt->get_result()->fetch_assoc();
                if ($h2hRow) {
                    $h2h = [
                        'id' => (int)$h2hRow['id'],
                        'home_team' => $h2hRow['home_team'],
                        'away_team' => $h2hRow['away_team'],
                        'home_score' => (int)$h2hRow['home_score'],
                        'away_score' => (int)$h2hRow['away_score'],
                        'match_date' => $h2hRow['match_date'],
                        'tournament_name' => $h2hRow['tournament_name'] ?? ''
                    ];
                }
                $h2hStmt->close();
            }
            $row['last_h2h'] = $h2h;

            $fixtures[] = $row;
        }
        $stmt->close();
        respond(['success' => true, 'date' => $today, 'fixtures' => $fixtures]);
        break;

    case 'login':
        $username = trim($body['username'] ?? '');
        $password = trim($body['password'] ?? '');
        if ($username === '' || $password === '') {
            respond(['success' => false, 'error' => 'Username and password are required.'], 400);
        }

        $stmt = $conn->prepare("SELECT * FROM app_users WHERE username = ? LIMIT 1");
        $stmt->bind_param('s', $username);
        $stmt->execute();
        $user = $stmt->get_result()->fetch_assoc();
        $stmt->close();

        if (!$user) {
            // Allow default admin / viewer fallback
            if ($username === 'admin' && $password === 'admin') {
                respond(['success' => true, 'user' => ['id' => 1, 'username' => 'admin', 'full_name' => 'Administrator', 'role' => 'admin', 'subscription_tier' => 'vip', 'allowed_generations' => ['1st Team', '2008', '2010', '2012', '2014'], 'allowed_tournaments' => [], 'allowed_clubs' => []]]);
            }
            if ($username === 'viewer' && $password === 'viewer') {
                respond(['success' => true, 'user' => ['id' => 2, 'username' => 'viewer', 'full_name' => 'Guest Viewer', 'role' => 'viewer', 'subscription_tier' => 'free', 'allowed_generations' => ['2014'], 'allowed_tournaments' => [], 'allowed_clubs' => []]]);
            }
            respond(['success' => false, 'error' => 'Invalid username or password.'], 401);
        }

        if ($password !== $user['password_hash'] && !password_verify($password, $user['password_hash'])) {
            respond(['success' => false, 'error' => 'Invalid username or password.'], 401);
        }

        respond([
            'success' => true,
            'user' => [
                'id' => (int)$user['id'],
                'username' => $user['username'],
                'full_name' => $user['full_name'],
                'phone' => $user['phone'] ?? null,
                'user_type' => $user['user_type'] ?? 'fan',
                'role' => $user['role'],
                'subscription_tier' => $user['subscription_tier'] ?? 'free',
                'preferred_generation' => $user['preferred_generation'] ?? '2014',
                'preferred_gender' => $user['preferred_gender'] ?? 'Boys',
                'followed_club_id' => isset($user['followed_club_id']) ? (int)$user['followed_club_id'] : null,
                'followed_club_name' => $user['followed_club_name'] ?? null,
                'followed_tournaments' => json_decode($user['followed_tournaments'] ?? '[]', true) ?: [],
                'followed_clubs' => json_decode($user['followed_clubs'] ?? '[]', true) ?: [],
                'allowed_generations' => json_decode($user['allowed_generations'] ?? '[]', true) ?: [],
                'allowed_tournaments' => json_decode($user['allowed_tournaments'] ?? '[]', true) ?: [],
                'allowed_clubs' => json_decode($user['allowed_clubs'] ?? '[]', true) ?: []
            ]
        ]);
        break;

    case 'signup':
        $username = trim($body['username'] ?? '');
        $password = trim($body['password'] ?? '');
        $fullName = trim($body['full_name'] ?? '');
        $phone = trim($body['phone'] ?? '');
        $userType = trim($body['user_type'] ?? 'fan');
        if (!in_array($userType, ['player', 'coach', 'referee', 'parent', 'fan'])) $userType = 'fan';
        $generation = trim($body['preferred_generation'] ?? '2014');
        $gender = trim($body['preferred_gender'] ?? 'Boys');
        if (!in_array($gender, ['Boys', 'Girls'])) $gender = 'Boys';
        $tier = trim($body['subscription_tier'] ?? 'free');
        if (!in_array($tier, ['free', 'vip'])) $tier = 'free';

        $followedClubId = isset($body['followed_club_id']) && $body['followed_club_id'] !== '' ? (int)$body['followed_club_id'] : null;
        $followedClubName = trim($body['followed_club_name'] ?? '');
        $followedTournaments = json_encode($body['followed_tournaments'] ?? []);
        $followedClubs = json_encode($body['followed_clubs'] ?? ($followedClubId ? [$followedClubId] : []));

        if ($fullName === '') $fullName = $username;

        if ($username === '' || $password === '') {
            respond(['success' => false, 'error' => 'Username and password are required.'], 400);
        }

        $chk = $conn->prepare("SELECT id FROM app_users WHERE username = ?");
        $chk->bind_param('s', $username);
        $chk->execute();
        if ($chk->get_result()->num_rows > 0) {
            $chk->close();
            respond(['success' => false, 'error' => 'Username already taken. Please pick another.'], 409);
        }
        $chk->close();

        $role = 'viewer'; // Public signups are Viewers (Free or VIP)
        $ins = $conn->prepare("INSERT INTO app_users (username, password_hash, full_name, phone, user_type, role, subscription_tier, preferred_generation, preferred_gender, followed_club_id, followed_club_name, followed_tournaments, followed_clubs) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        $ins->bind_param('sssssssssisss', $username, $password, $fullName, $phone, $userType, $role, $tier, $generation, $gender, $followedClubId, $followedClubName, $followedTournaments, $followedClubs);
        $ins->execute();
        $newId = $ins->insert_id;
        $ins->close();

        respond([
            'success' => true,
            'user' => [
                'id' => $newId,
                'username' => $username,
                'full_name' => $fullName,
                'phone' => $phone,
                'user_type' => $userType,
                'role' => 'viewer',
                'subscription_tier' => $tier,
                'preferred_generation' => $generation,
                'preferred_gender' => $gender,
                'followed_club_id' => $followedClubId,
                'followed_club_name' => $followedClubName,
                'followed_tournaments' => json_decode($followedTournaments, true) ?: [],
                'followed_clubs' => json_decode($followedClubs, true) ?: [],
                'allowed_generations' => [$generation],
                'allowed_tournaments' => [],
                'allowed_clubs' => $followedClubId ? [$followedClubId] : []
            ],
            'message' => 'Account created successfully!'
        ]);
        break;

    case 'update_preferences':
        $username = trim($body['username'] ?? '');
        $gen = trim($body['preferred_generation'] ?? '2014');
        $fClubId = isset($body['followed_club_id']) && $body['followed_club_id'] !== '' ? (int)$body['followed_club_id'] : null;
        $fClubName = trim($body['followed_club_name'] ?? '');
        $fTourneys = json_encode($body['followed_tournaments'] ?? []);
        $fClubs = json_encode($body['followed_clubs'] ?? []);

        if ($username !== '') {
            $upd = $conn->prepare("UPDATE app_users SET preferred_generation = ?, followed_club_id = ?, followed_club_name = ?, followed_tournaments = ?, followed_clubs = ? WHERE username = ?");
            $upd->bind_param('sissss', $gen, $fClubId, $fClubName, $fTourneys, $fClubs, $username);
            $upd->execute();
            $upd->close();
        }
        respond(['success' => true, 'message' => 'Preferences updated!']);
        break;

    case 'update_profile':
        $username = trim($body['username'] ?? '');
        $fullName = trim($body['full_name'] ?? '');
        $phone = trim($body['phone'] ?? '');
        $userType = trim($body['user_type'] ?? 'fan');
        $gen = trim($body['preferred_generation'] ?? '2014');
        $gender = trim($body['preferred_gender'] ?? 'Boys');
        $fClubId = isset($body['followed_club_id']) && $body['followed_club_id'] !== '' ? (int)$body['followed_club_id'] : null;
        $fClubName = trim($body['followed_club_name'] ?? '');
        $newPass = trim($body['password'] ?? '');

        if ($username === '') {
            respond(['success' => false, 'error' => 'Username is required.'], 400);
        }

        if ($newPass !== '') {
            $upd = $conn->prepare("UPDATE app_users SET full_name = ?, phone = ?, user_type = ?, preferred_generation = ?, preferred_gender = ?, followed_club_id = ?, followed_club_name = ?, password_hash = ? WHERE username = ?");
            $upd->bind_param('sssssisss', $fullName, $phone, $userType, $gen, $gender, $fClubId, $fClubName, $newPass, $username);
        } else {
            $upd = $conn->prepare("UPDATE app_users SET full_name = ?, phone = ?, user_type = ?, preferred_generation = ?, preferred_gender = ?, followed_club_id = ?, followed_club_name = ? WHERE username = ?");
            $upd->bind_param('sssssiss', $fullName, $phone, $userType, $gen, $gender, $fClubId, $fClubName, $username);
        }
        $upd->execute();
        $upd->close();
        respond(['success' => true, 'message' => 'Profile updated successfully!']);
        break;

    case 'toggle_follow':
        $targetType = trim($body['type'] ?? ''); // 'tournament' or 'club'
        $targetId = (int)($body['id'] ?? 0);
        $username = trim($body['username'] ?? '');
        if ($targetId <= 0 || $username === '') {
            respond(['success' => false, 'error' => 'Target ID and username required.'], 400);
        }

        $stmt = $conn->prepare("SELECT followed_tournaments, followed_clubs FROM app_users WHERE username = ? LIMIT 1");
        $stmt->bind_param('s', $username);
        $stmt->execute();
        $row = $stmt->get_result()->fetch_assoc();
        $stmt->close();

        $fTourneys = json_decode($row['followed_tournaments'] ?? '[]', true) ?: [];
        $fClubs = json_decode($row['followed_clubs'] ?? '[]', true) ?: [];

        $isFollowed = false;
        if ($targetType === 'tournament') {
            if (in_array($targetId, $fTourneys)) {
                $fTourneys = array_values(array_diff($fTourneys, [$targetId]));
                $isFollowed = false;
            } else {
                $fTourneys[] = $targetId;
                $isFollowed = true;
            }
        } elseif ($targetType === 'club') {
            if (in_array($targetId, $fClubs)) {
                $fClubs = array_values(array_diff($fClubs, [$targetId]));
                $isFollowed = false;
            } else {
                $fClubs[] = $targetId;
                $isFollowed = true;
            }
        }

        $sTourneys = json_encode($fTourneys);
        $sClubs = json_encode($fClubs);
        $upd = $conn->prepare("UPDATE app_users SET followed_tournaments = ?, followed_clubs = ? WHERE username = ?");
        $upd->bind_param('sss', $sTourneys, $sClubs, $username);
        $upd->execute();
        $upd->close();

        respond([
            'success' => true,
            'is_followed' => $isFollowed,
            'followed_tournaments' => $fTourneys,
            'followed_clubs' => $fClubs,
            'message' => $isFollowed ? 'Added to your favorites/following list!' : 'Removed from your following list.'
        ]);
        break;

    case 'notifications':
        $username = trim($_GET['username'] ?? '');
        $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 30;
        
        $res = $conn->query("SELECT * FROM app_notifications ORDER BY id DESC LIMIT $limit");
        $notifs = [];
        if ($res) {
            while ($n = $res->fetch_assoc()) {
                $n['id'] = (int)$n['id'];
                $n['tournament_id'] = $n['tournament_id'] ? (int)$n['tournament_id'] : null;
                $n['club_id'] = $n['club_id'] ? (int)$n['club_id'] : null;
                $notifs[] = $n;
            }
        }
        respond(['success' => true, 'notifications' => $notifs]);
        break;

    case 'users':
        $res = $conn->query("SELECT id, username, full_name, phone, user_type, role, subscription_tier, preferred_generation, preferred_gender, followed_club_name, allowed_generations, allowed_tournaments, allowed_clubs, created_at FROM app_users ORDER BY id ASC");
        $users = [];
        if ($res) {
            while ($u = $res->fetch_assoc()) {
                $u['id'] = (int)$u['id'];
                $u['allowed_generations'] = json_decode($u['allowed_generations'] ?? '[]', true) ?: [];
                $u['allowed_tournaments'] = json_decode($u['allowed_tournaments'] ?? '[]', true) ?: [];
                $u['allowed_clubs'] = json_decode($u['allowed_clubs'] ?? '[]', true) ?: [];
                $users[] = $u;
            }
        }
        respond(['success' => true, 'users' => $users]);
        break;

    case 'add_user':
        $username = trim($body['username'] ?? '');
        $password = trim($body['password'] ?? '');
        $fullName = trim($body['full_name'] ?? '');
        $phone = trim($body['phone'] ?? '');
        $userType = trim($body['user_type'] ?? 'fan');
        $role = trim($body['role'] ?? 'viewer');
        $tier = trim($body['subscription_tier'] ?? 'free');
        if (!in_array($role, ['admin', 'viewer'], true)) $role = 'viewer';
        if (!in_array($tier, ['free', 'vip'], true)) $tier = 'free';
        if ($fullName === '') $fullName = $username;

        if ($username === '' || $password === '') {
            respond(['success' => false, 'error' => 'Username and password are required.'], 400);
        }

        $chk = $conn->prepare("SELECT id FROM app_users WHERE username = ?");
        $chk->bind_param('s', $username);
        $chk->execute();
        if ($chk->get_result()->num_rows > 0) {
            $chk->close();
            respond(['success' => false, 'error' => 'Username already exists.'], 409);
        }
        $chk->close();

        $allowedGens = json_encode($body['allowed_generations'] ?? ['2014']);
        $allowedTourneys = json_encode($body['allowed_tournaments'] ?? []);
        $allowedClubs = json_encode($body['allowed_clubs'] ?? []);

        $ins = $conn->prepare("INSERT INTO app_users (username, password_hash, full_name, phone, user_type, role, subscription_tier, allowed_generations, allowed_tournaments, allowed_clubs) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        $ins->bind_param('ssssssssss', $username, $password, $fullName, $phone, $userType, $role, $tier, $allowedGens, $allowedTourneys, $allowedClubs);
        $ins->execute();
        $newId = $ins->insert_id;
        $ins->close();

        respond(['success' => true, 'id' => $newId, 'message' => "User '$username' created!"]);
        break;

    case 'edit_user':
        $id = (int)($body['id'] ?? 0);
        $fullName = trim($body['full_name'] ?? '');
        $phone = trim($body['phone'] ?? '');
        $userType = trim($body['user_type'] ?? 'fan');
        $role = trim($body['role'] ?? 'viewer');
        $tier = trim($body['subscription_tier'] ?? 'free');
        $newPass = trim($body['password'] ?? '');

        $allowedGens = json_encode($body['allowed_generations'] ?? []);
        $allowedTourneys = json_encode($body['allowed_tournaments'] ?? []);
        $allowedClubs = json_encode($body['allowed_clubs'] ?? []);

        if ($id <= 0) respond(['success' => false, 'error' => 'Valid user ID required.'], 400);
        if (!in_array($role, ['admin', 'viewer'], true)) $role = 'viewer';
        if (!in_array($tier, ['free', 'vip'], true)) $tier = 'free';

        if ($newPass !== '') {
            $upd = $conn->prepare("UPDATE app_users SET full_name = ?, phone = ?, user_type = ?, role = ?, subscription_tier = ?, allowed_generations = ?, allowed_tournaments = ?, allowed_clubs = ?, password_hash = ? WHERE id = ?");
            $upd->bind_param('sssssssssi', $fullName, $phone, $userType, $role, $tier, $allowedGens, $allowedTourneys, $allowedClubs, $newPass, $id);
        } else {
            $upd = $conn->prepare("UPDATE app_users SET full_name = ?, phone = ?, user_type = ?, role = ?, subscription_tier = ?, allowed_generations = ?, allowed_tournaments = ?, allowed_clubs = ? WHERE id = ?");
            $upd->bind_param('ssssssssi', $fullName, $phone, $userType, $role, $tier, $allowedGens, $allowedTourneys, $allowedClubs, $id);
        }
        $upd->execute();
        $upd->close();
        respond(['success' => true, 'message' => 'User updated successfully!']);
        break;

    case 'delete_user':
        $id = (int)($_GET['id'] ?? $_GET['user_id'] ?? $body['id'] ?? $body['user_id'] ?? 0);
        if ($id <= 0) {
            respond(['success' => false, 'error' => 'Valid user ID required.'], 400);
        }
        $conn->query("DELETE FROM app_users WHERE id = $id");
        respond(['success' => true, 'message' => 'User deleted successfully.']);
        break;

    default:
        respond(['success' => false, 'error' => 'Unknown API action.'], 404);
}
