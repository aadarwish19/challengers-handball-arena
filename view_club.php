<?php
$host = 'sql104.infinityfree.com';
$user = 'if0_43575069';
$password = 'wfIG5XWb5qkI';
$dbname = 'if0_43575069_challengers_db';

$conn = new mysqli($host, $user, $password, $dbname);
if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}
$conn->set_charset('utf8mb4');

$club_id = isset($_GET['id']) ? intval($_GET['id']) : 0;

$club_result = $conn->query("SELECT * FROM clubs WHERE id = $club_id");
if (!$club_result || $club_result->num_rows == 0) {
    die("Club not found.");
}
$club = $club_result->fetch_assoc();
$club_name = trim($club['club_name']);
$club_name_escaped = $conn->real_escape_string($club_name);

$allowed_gens = !empty($club['generations']) ? explode(',', $club['generations']) : array('2014');
$allowed_gens = array_map('trim', $allowed_gens);

$selected_gen = isset($_GET['generation']) ? $_GET['generation'] : $allowed_gens[0];
if (!in_array($selected_gen, $allowed_gens)) {
    $selected_gen = $allowed_gens[0];
}

$selected_division = isset($_GET['division']) ? $_GET['division'] : 'Boys';
if (!in_array($selected_division, array('Boys', 'Girls'))) {
    $selected_division = 'Boys';
}

$logo = (!empty($club['logo_url']) && file_exists($club['logo_url'])) ? $club['logo_url'] : 'https://via.placeholder.com/80';

$club_logos = array();
$c_query = $conn->query("SELECT club_name, logo_url FROM clubs");
if ($c_query) {
    while($c_row = $c_query->fetch_assoc()) {
        if (!empty($c_row['logo_url']) && file_exists($c_row['logo_url'])) {
            $club_logos[trim($c_row['club_name'])] = $c_row['logo_url'];
        }
    }
}
$club_logos[$club_name] = $logo;

$matching_tournaments = array();
$t_query = $conn->query("SELECT id FROM tournaments WHERE birth_year = '$selected_gen' AND (division = '$selected_division' OR division = 'Boys & Girls')");
if ($t_query && $t_query->num_rows > 0) {
    while($t_row = $t_query->fetch_assoc()) {
        $matching_tournaments[] = $t_row['id'];
    }
}
$tournament_ids = !empty($matching_tournaments) ? implode(',', $matching_tournaments) : '0';

// 1. Find all opponents that play against this club in these tournaments to determine its group/pool
$group_teams = array($club_name);
$m_query = $conn->query("SELECT home_team, away_team FROM matches WHERE tournament_id IN ($tournament_ids) AND (home_team = '$club_name_escaped' OR away_team = '$club_name_escaped')");
if ($m_query && $m_query->num_rows > 0) {
    while($m_row = $m_query->fetch_assoc()) {
        $h = trim($m_row['home_team']);
        $a = trim($m_row['away_team']);
        if (!in_array($h, $group_teams)) { $group_teams[] = $h; }
        if (!in_array($a, $group_teams)) { $group_teams[] = $a; }
    }
}

// Format team names for SQL IN clause
$escaped_group_teams = array();
foreach($group_teams as $t) {
    $escaped_group_teams[] = "'" . $conn->real_escape_string($t) . "'";
}
$group_teams_sql = implode(',', $escaped_group_teams);

// 2. Fetch Standings STRICTLY for the teams in this club's group/matches
$standings_result = $conn->query("SELECT * FROM standings WHERE tournament_id IN ($tournament_ids) AND team_name IN ($group_teams_sql) ORDER BY points DESC, (goals_for - goals_against) DESC");

// 3. Fetch Matches for this club
$results_result = $conn->query("SELECT * FROM matches WHERE tournament_id IN ($tournament_ids) AND (home_team = '$club_name_escaped' OR away_team = '$club_name_escaped') ORDER BY match_date DESC");
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title><?php echo htmlspecialchars($club['club_name']); ?> - Profile & Standings</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
        .gold-gradient-text { background: linear-gradient(135deg, #FFF6BD 0%, #D4AF37 50%, #996515 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .gold-glow { box-shadow: 0 0 20px rgba(212, 175, 55, 0.1); }
    </style>
</head>
<body class="min-h-screen bg-neutral-950 text-neutral-100 flex font-sans antialiased">

    <!-- SIDEBAR -->
    <aside class="w-64 bg-neutral-900 border-r border-neutral-800 flex flex-col justify-between hidden md:flex sticky top-0 h-screen">
        <div class="p-6">
            <div class="flex items-center space-x-3 mb-8">
                <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-500/20 to-neutral-900 border border-yellow-500/40 flex items-center justify-center text-yellow-500 font-bold">C</div>
                <div>
                    <h2 class="text-lg font-bold tracking-wider gold-gradient-text uppercase">Challenger's</h2>
                    <p class="text-[10px] text-neutral-400 uppercase">Management</p>
                </div>
            </div>
            <nav class="space-y-1">
                <a href="dashboard.php" class="flex items-center space-x-3 px-4 py-3 rounded-xl text-neutral-400 hover:text-white text-xs font-semibold uppercase">📊 Dashboard</a>
                <a href="tournaments.php" class="flex items-center space-x-3 px-4 py-3 rounded-xl text-neutral-400 hover:text-white text-xs font-semibold uppercase">🏆 Tournaments</a>
                <a href="clubs.php" class="flex items-center space-x-3 px-4 py-3 rounded-xl text-xs font-semibold uppercase transition-all bg-yellow-500/10 text-yellow-400 border border-yellow-500/20">🛡️ Clubs Directory</a>
            </nav>
        </div>
        <div class="p-4 border-t border-neutral-800">
            <a href="clubs.php" class="flex items-center space-x-3 px-4 py-3 rounded-xl text-neutral-400 hover:bg-neutral-800 text-xs">← Back to Clubs</a>
        </div>
    </aside>

    <!-- MAIN CONTENT -->
    <main class="flex-1 flex flex-col p-8 space-y-8 overflow-y-auto">
        
        <!-- Club Header Banner -->
        <div class="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 gold-glow flex flex-wrap items-center justify-between gap-6">
            <div class="flex items-center space-x-4">
                <div class="w-20 h-20 rounded-2xl bg-neutral-950 border border-yellow-500/40 overflow-hidden shadow-lg flex-shrink-0 flex items-center justify-center">
                    <img src="<?php echo htmlspecialchars($logo); ?>" class="w-full h-full object-cover">
                </div>
                <div>
                    <span class="inline-block px-3 py-1 bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 text-[10px] font-bold rounded-full uppercase tracking-wider mb-1">📍 <?php echo htmlspecialchars($club['location']); ?></span>
                    <h1 class="text-2xl font-extrabold text-neutral-100"><?php echo htmlspecialchars($club['club_name']); ?></h1>
                    <p class="text-xs text-neutral-400 mt-1">Default Division: <span class="text-yellow-400 font-semibold"><?php echo htmlspecialchars($club['gender']); ?></span></p>
                </div>
            </div>

            <!-- Controls: Division Selector & Generation Selector -->
            <div class="flex flex-wrap items-center gap-4">
                <!-- Boys / Girls Division Toggle -->
                <div class="bg-neutral-950 p-1.5 rounded-xl border border-neutral-800 flex gap-1">
                    <a href="view_club.php?id=<?php echo $club_id; ?>&generation=<?php echo urlencode($selected_gen); ?>&division=Boys" 
                       class="px-3 py-2 rounded-lg text-xs font-bold uppercase transition-all <?php echo ($selected_division == 'Boys') ? 'bg-yellow-500 text-neutral-950 shadow-md' : 'text-neutral-400 hover:text-white hover:bg-neutral-900'; ?>">
                        Boys
                    </a>
                    <a href="view_club.php?id=<?php echo $club_id; ?>&generation=<?php echo urlencode($selected_gen); ?>&division=Girls" 
                       class="px-3 py-2 rounded-lg text-xs font-bold uppercase transition-all <?php echo ($selected_division == 'Girls') ? 'bg-yellow-500 text-neutral-950 shadow-md' : 'text-neutral-400 hover:text-white hover:bg-neutral-900'; ?>">
                        Girls
                    </a>
                </div>

                <!-- Generation Selector Tabs -->
                <div class="bg-neutral-950 p-1.5 rounded-xl border border-neutral-800 flex flex-wrap gap-1">
                    <?php foreach($allowed_gens as $gen): ?>
                        <a href="view_club.php?id=<?php echo $club_id; ?>&generation=<?php echo urlencode($gen); ?>&division=<?php echo urlencode($selected_division); ?>" 
                           class="px-3 py-2 rounded-lg text-xs font-bold uppercase transition-all <?php echo ($selected_gen == $gen) ? 'bg-yellow-500 text-neutral-950 shadow-md' : 'text-neutral-400 hover:text-white hover:bg-neutral-900'; ?>">
                            <?php echo htmlspecialchars($gen); ?>
                        </a>
                    <?php endforeach; ?>
                </div>
            </div>
        </div>

        <!-- GENERATION & DIVISION FOCUS BANNER -->
        <div class="flex items-center justify-between px-2">
            <h2 class="text-sm font-bold uppercase tracking-wider text-neutral-300">
                📊 Statistics for: <span class="text-yellow-400"><?php echo htmlspecialchars($selected_division); ?> Division</span> • <span class="text-yellow-400">Category: <?php echo htmlspecialchars($selected_gen); ?></span>
            </h2>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            <!-- STANDINGS SECTION -->
            <div class="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden gold-glow">
                <div class="p-6 border-b border-neutral-800 flex items-center justify-between">
                    <h3 class="text-sm font-bold uppercase tracking-wider text-neutral-200">🏆 Group Standings</h3>
                    <span class="text-xs text-neutral-400"><?php echo htmlspecialchars($selected_division); ?> - <?php echo htmlspecialchars($selected_gen); ?></span>
                </div>
                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse">
                        <thead>
                            <tr class="bg-neutral-950 text-neutral-400 text-[10px] uppercase tracking-wider border-b border-neutral-800">
                                <th class="p-3">Rank / Team Name</th>
                                <th class="p-3 text-center">P</th>
                                <th class="p-3 text-center">W</th>
                                <th class="p-3 text-center">D</th>
                                <th class="p-3 text-center">L</th>
                                <th class="p-3 text-center">GD</th>
                                <th class="p-3 text-right">Pts</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-neutral-800 text-xs">
                            <?php if ($standings_result && $standings_result->num_rows > 0): ?>
                                <?php 
                                $rank = 1;
                                while($row = $standings_result->fetch_assoc()): 
                                    $team_name = trim($row['team_name'] ?? '');
                                    $gd = intval($row['goals_for'] ?? 0) - intval($row['goals_against'] ?? 0);
                                    $gd_display = ($gd > 0) ? '+' . $gd : $gd;
                                    $is_current_club = (strcasecmp($team_name, $club_name) === 0);
                                    $t_logo = isset($club_logos[$team_name]) ? $club_logos[$team_name] : 'https://via.placeholder.com/30';
                                ?>
                                    <tr class="hover:bg-neutral-800/40 <?php echo $is_current_club ? 'bg-yellow-500/10 border-l-4 border-yellow-500' : ''; ?>">
                                        <td class="p-3 flex items-center space-x-2.5 font-bold <?php echo $is_current_club ? 'text-yellow-400' : 'text-white'; ?>">
                                            <span class="text-neutral-400 w-4"><?php echo $rank++; ?>.</span>
                                            <div class="w-6 h-6 rounded-lg bg-neutral-950 border border-neutral-700 overflow-hidden flex-shrink-0 flex items-center justify-center">
                                                <img src="<?php echo htmlspecialchars($t_logo); ?>" class="w-full h-full object-cover">
                                            </div>
                                            <span><?php echo htmlspecialchars($team_name); ?></span>
                                            <?php if($is_current_club): ?>
                                                <span class="ml-2 px-1.5 py-0.5 rounded text-[9px] bg-yellow-500 text-neutral-950 font-extrabold uppercase">This Club</span>
                                            <?php endif; ?>
                                        </td>
                                        <td class="p-3 text-center text-neutral-300"><?php echo intval($row['played'] ?? 0); ?></td>
                                        <td class="p-3 text-center text-green-400"><?php echo intval($row['won'] ?? 0); ?></td>
                                        <td class="p-3 text-center text-yellow-400"><?php echo intval($row['drawn'] ?? 0); ?></td>
                                        <td class="p-3 text-center text-red-400"><?php echo intval($row['lost'] ?? 0); ?></td>
                                        <td class="p-3 text-center text-neutral-300"><?php echo $gd_display; ?></td>
                                        <td class="p-3 text-right font-extrabold text-yellow-400"><?php echo intval($row['points'] ?? 0); ?></td>
                                    </tr>
                                <?php endwhile; ?>
                            <?php else: ?>
                                <tr>
                                    <td colspan="7" class="p-8 text-center text-neutral-500">
                                        No standings records found for <b><?php echo htmlspecialchars($selected_division); ?></b> / <b><?php echo htmlspecialchars($selected_gen); ?></b>.
                                    </td>
                                </tr>
                            <?php endif; ?>
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- MATCHES PLAYED SECTION -->
            <div class="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden gold-glow">
                <div class="p-6 border-b border-neutral-800 flex items-center justify-between">
                    <h3 class="text-sm font-bold uppercase tracking-wider text-neutral-200">⚽ Club Matches</h3>
                    <span class="text-xs text-neutral-400"><?php echo htmlspecialchars($selected_division); ?> - <?php echo htmlspecialchars($selected_gen); ?></span>
                </div>
                <div class="divide-y divide-neutral-800 max-h-[480px] overflow-y-auto">
                    <?php if ($results_result && $results_result->num_rows > 0): ?>
                        <?php while($match = $results_result->fetch_assoc()): 
                            $home_team = trim($match['home_team'] ?? '');
                            $away_team = trim($match['away_team'] ?? '');
                            $home_score = intval($match['home_score'] ?? 0);
                            $away_score = intval($match['away_score'] ?? 0);
                            $status = $match['match_status'] ?? 'Finished';
                            
                            $home_logo = isset($club_logos[$home_team]) ? $club_logos[$home_team] : 'https://via.placeholder.com/30';
                            $away_logo = isset($club_logos[$away_team]) ? $club_logos[$away_team] : 'https://via.placeholder.com/30';

                            $home_highlight = '';
                            $away_highlight = '';
                            if ($status == 'Finished') {
                                if ($home_score > $away_score) {
                                    $home_highlight = (strcasecmp($home_team, $club_name) === 0) ? 'text-yellow-400 font-extrabold underline' : 'text-yellow-400 font-bold';
                                    $away_highlight = 'text-neutral-400';
                                } elseif ($away_score > $home_score) {
                                    $away_highlight = (strcasecmp($away_team, $club_name) === 0) ? 'text-yellow-400 font-extrabold underline' : 'text-yellow-400 font-bold';
                                    $home_highlight = 'text-neutral-400';
                                } else {
                                    $home_highlight = 'text-white';
                                    $away_highlight = 'text-white';
                                }
                            }
                        ?>
                            <div class="p-4 flex items-center justify-between hover:bg-neutral-800/40 text-xs">
                                <span class="text-neutral-500 w-20"><?php echo date('M d', strtotime($match['match_date'] ?? 'now')); ?></span>
                                
                                <div class="flex items-center space-x-3 flex-1 justify-center">
                                    <div class="flex items-center space-x-2 justify-end flex-1">
                                        <span class="<?php echo $home_highlight; ?> text-right"><?php echo htmlspecialchars($home_team); ?></span>
                                        <div class="w-6 h-6 rounded-lg bg-neutral-950 border border-neutral-700 overflow-hidden flex-shrink-0 flex items-center justify-center">
                                            <img src="<?php echo htmlspecialchars($home_logo); ?>" class="w-full h-full object-cover">
                                        </div>
                                    </div>

                                    <span class="px-3 py-1 bg-neutral-950 border border-yellow-500/30 text-yellow-400 rounded-lg font-extrabold">
                                        <?php echo ($status == 'Scheduled') ? 'vs' : $home_score . ' - ' . $away_score; ?>
                                    </span>

                                    <div class="flex items-center space-x-2 justify-start flex-1">
                                        <div class="w-6 h-6 rounded-lg bg-neutral-950 border border-neutral-700 overflow-hidden flex-shrink-0 flex items-center justify-center">
                                            <img src="<?php echo htmlspecialchars($away_logo); ?>" class="w-full h-full object-cover">
                                        </div>
                                        <span class="<?php echo $away_highlight; ?> text-left"><?php echo htmlspecialchars($away_team); ?></span>
                                    </div>
                                </div>

                                <span class="w-20 text-right">
                                    <span class="px-2 py-0.5 rounded text-[10px] <?php echo ($status == 'Finished') ? 'bg-green-950/60 text-green-400 border border-green-500/30' : 'bg-neutral-800 text-neutral-300'; ?>">
                                        <?php echo htmlspecialchars($status); ?>
                                    </span>
                                </span>
                            </div>
                        <?php endwhile; ?>
                    <?php else: ?>
                        <div class="p-12 text-center text-neutral-500 text-xs">
                            No match results available for <b><?php echo htmlspecialchars($selected_division); ?></b> / <b><?php echo htmlspecialchars($selected_gen); ?></b>.
                        </div>
                    <?php endif; ?>
                </div>
            </div>

        </div>

    </main>

</body>
</html>