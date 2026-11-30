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

// Get Tournament ID from URL
$tournament_id = isset($_GET['id']) ? intval($_GET['id']) : 1;

// Fetch Tournament Details
$t_result = $conn->query("SELECT * FROM tournaments WHERE id = $tournament_id");
$tournament = $t_result->fetch_assoc();

if (!$tournament) {
    die("Tournament not found.");
}

$message = "";

// Handle Creating a Round with N Groups
if ($_SERVER["REQUEST_METHOD"] == "POST" && isset($_POST['create_round_groups'])) {
    $round_name = $conn->real_escape_string($_POST['round_name']);
    $group_count = intval($_POST['group_count']);

    if (!empty($round_name) && $group_count > 0) {
        $conn->query("INSERT INTO tournament_rounds (tournament_id, round_name, group_count) VALUES ($tournament_id, '$round_name', $group_count)");
        $round_id = $conn->insert_id;

        for ($i = 1; $i <= $group_count; $i++) {
            $group_label = ($group_count <= 26) ? "Group " . chr(64 + $i) : "Group $i";
            $conn->query("INSERT INTO tournament_groups (tournament_id, round_id, group_name) VALUES ($tournament_id, $round_id, '$group_label')");
        }
        $message = "Round '$round_name' created successfully with $group_count groups!";
    } else {
        $message = "Please enter a valid round name and group count.";
    }
}

// Handle Editing a Round Name
if ($_SERVER["REQUEST_METHOD"] == "POST" && isset($_POST['edit_round'])) {
    $round_id = intval($_POST['round_id']);
    $round_name = $conn->real_escape_string($_POST['round_name']);
    
    $conn->query("UPDATE tournament_rounds SET round_name = '$round_name' WHERE id = $round_id");
    $message = "Round updated successfully!";
}

// Handle Editing a Specific Group Name
if ($_SERVER["REQUEST_METHOD"] == "POST" && isset($_POST['edit_group'])) {
    $group_id = intval($_POST['group_id']);
    $group_name = $conn->real_escape_string($_POST['group_name']);
    
    $conn->query("UPDATE tournament_groups SET group_name = '$group_name' WHERE id = $group_id");
    $message = "Group updated successfully!";
}

// Handle Generating Home & Away Fixtures for ALL Groups in a Round
if (isset($_GET['generate_round_fixtures'])) {
    $round_id = intval($_GET['generate_round_fixtures']);
    
    $r_res = $conn->query("SELECT round_name FROM tournament_rounds WHERE id = $round_id");
    $r_row = $r_res->fetch_assoc();
    $round_name = $r_row['round_name'] ?? 'Round';

    $groups_res = $conn->query("SELECT * FROM tournament_groups WHERE round_id = $round_id");
    $fixtures_created = 0;
    $days_offset = 1;

    while($gr = $groups_res->fetch_assoc()) {
        $gid = $gr['id'];
        $gname = $gr['group_name'];

        $t_res = $conn->query("SELECT gt.team_name, c.location FROM group_teams gt LEFT JOIN clubs c ON gt.team_name = c.club_name WHERE gt.group_id = $gid");
        $teams = [];
        while($tr = $t_res->fetch_assoc()) {
            $teams[] = $tr;
        }

        $count = count($teams);
        if ($count >= 2) {
            for ($leg = 1; $leg <= 2; $leg++) {
                for ($i = 0; $i < $count; $i++) {
                    for ($j = 0; $j < $count; $j++) {
                        if ($i != $j) {
                            $home = ($leg == 1) ? $teams[$i] : $teams[$j];
                            $away = ($leg == 1) ? $teams[$j] : $teams[$i];

                            $h_name = $conn->real_escape_string($home['team_name']);
                            $a_name = $conn->real_escape_string($away['team_name']);
                            $loc = $conn->real_escape_string($home['location'] ?? 'Home Ground');
                            $stage = "$round_name - $gname (Leg $leg)";
                            
                            $date = date('Y-m-d H:i:s', strtotime("+$days_offset days 16:00:00"));
                            $days_offset++; 

                            $conn->query("INSERT INTO matches (tournament_id, home_team, away_team, match_date, stage, location, match_status) VALUES ($tournament_id, '$h_name', '$a_name', '$date', '$stage', '$loc', 'Scheduled')");
                            $fixtures_created++;
                        }
                    }
                }
            }
        }
    }
    header("Location: tournament_details.php?id=$tournament_id&tab=matches");
    exit();
}

// Handle Deleting a Specific Group
if (isset($_GET['delete_group'])) {
    $group_id = intval($_GET['delete_group']);
    $conn->query("DELETE FROM group_teams WHERE group_id = $group_id");
    $conn->query("DELETE FROM tournament_groups WHERE id = $group_id");
    header("Location: tournament_details.php?id=$tournament_id&tab=overview");
    exit();
}

// Handle Deleting a Round (and its associated groups)
if (isset($_GET['delete_round'])) {
    $round_id = intval($_GET['delete_round']);
    $conn->query("DELETE FROM group_teams WHERE group_id IN (SELECT id FROM tournament_groups WHERE round_id = $round_id)");
    $conn->query("DELETE FROM tournament_groups WHERE round_id = $round_id");
    $conn->query("DELETE FROM tournament_rounds WHERE id = $round_id");
    header("Location: tournament_details.php?id=$tournament_id&tab=overview");
    exit();
}

// Handle Adding a Team to a Group
if ($_SERVER["REQUEST_METHOD"] == "POST" && isset($_POST['add_team_to_group'])) {
    $group_id = intval($_POST['group_id']);
    $team_name = $conn->real_escape_string($_POST['team_name']);
    
    $g_info = $conn->query("SELECT round_id FROM tournament_groups WHERE id = $group_id")->fetch_assoc();
    $round_id = $g_info['round_id'] ?? 0;

    $check_round = $conn->query("SELECT gt.* FROM group_teams gt 
                                 JOIN tournament_groups tg ON gt.group_id = tg.id 
                                 WHERE tg.round_id = $round_id AND gt.team_name = '$team_name'");

    if ($check_round->num_rows > 0) {
        $message = "Error: '$team_name' is already assigned to a group in this round!";
    } else {
        $conn->query("INSERT INTO group_teams (group_id, round_id, team_name) VALUES ($group_id, $round_id, '$team_name')");
        
        $chk_st = $conn->query("SELECT * FROM standings WHERE tournament_id = $tournament_id AND team_name = '$team_name'");
        if ($chk_st->num_rows == 0) {
            $conn->query("INSERT INTO standings (tournament_id, team_name, played, won, drawn, lost, goals_for, goals_against, points) VALUES ($tournament_id, '$team_name', 0, 0, 0, 0, 0, 0, 0)");
        }
        $message = "Team added to group successfully!";
    }
}

// Handle Adding a Match Fixture
if ($_SERVER["REQUEST_METHOD"] == "POST" && isset($_POST['add_match'])) {
    $home_team = $conn->real_escape_string($_POST['home_team']);
    $away_team = $conn->real_escape_string($_POST['away_team']);
    $match_date = $conn->real_escape_string($_POST['match_date']);
    $stage = $conn->real_escape_string($_POST['stage']);
    $location = $conn->real_escape_string($_POST['location']);

    $conn->query("INSERT INTO matches (tournament_id, home_team, away_team, match_date, stage, location, match_status) VALUES ($tournament_id, '$home_team', '$away_team', '$match_date', '$stage', '$location', 'Scheduled')");
    $message = "Match fixture scheduled successfully!";
}

// Handle Editing a Match Fixture
if ($_SERVER["REQUEST_METHOD"] == "POST" && isset($_POST['edit_match'])) {
    $match_id = intval($_POST['match_id']);
    $home_team = $conn->real_escape_string($_POST['home_team']);
    $away_team = $conn->real_escape_string($_POST['away_team']);
    $match_date = $conn->real_escape_string($_POST['match_date']);
    $stage = $conn->real_escape_string($_POST['stage']);
    $location = $conn->real_escape_string($_POST['location']);

    $conn->query("UPDATE matches SET home_team = '$home_team', away_team = '$away_team', match_date = '$match_date', stage = '$stage', location = '$location' WHERE id = $match_id");
    $message = "Match fixture updated successfully!";
}

// Handle Deleting a Match Fixture (WITH STANDINGS ROLLBACK using Win=3, Draw=2, Lose=1)
if (isset($_GET['delete_match'])) {
    $match_id = intval($_GET['delete_match']);
    
    $m_res = $conn->query("SELECT * FROM matches WHERE id = $match_id");
    $match_data = $m_res->fetch_assoc();

    if ($match_data && $match_data['match_status'] == 'Finished') {
        $home = $conn->real_escape_string($match_data['home_team']);
        $away = $conn->real_escape_string($match_data['away_team']);
        $ohs = intval($match_data['home_score']);
        $oas = intval($match_data['away_score']);
        
        $old_hw = ($ohs > $oas) ? 1 : 0;
        $old_aw = ($ohs < $oas) ? 1 : 0;
        $old_d  = ($ohs == $oas) ? 1 : 0;
        $old_hl = ($ohs < $oas) ? 1 : 0;
        $old_al = ($ohs > $oas) ? 1 : 0;
        
        // Win=3, Draw=2, Lose=1
        $old_hp = ($old_hw * 3) + ($old_d * 2) + ($old_hl * 1);
        $old_ap = ($old_aw * 3) + ($old_d * 2) + ($old_al * 1);

        $conn->query("UPDATE standings SET played = played - 1, won = won - $old_hw, drawn = drawn - $old_d, lost = lost - $old_hl, goals_for = goals_for - $ohs, goals_against = goals_against - $oas, points = points - $old_hp WHERE tournament_id = $tournament_id AND team_name = '$home'");
        $conn->query("UPDATE standings SET played = played - 1, won = won - $old_aw, drawn = drawn - $old_d, lost = lost - $old_al, goals_for = goals_for - $oas, goals_against = goals_against - $ohs, points = points - $old_ap WHERE tournament_id = $tournament_id AND team_name = '$away'");
    }

    $conn->query("DELETE FROM matches WHERE id = $match_id");
    header("Location: tournament_details.php?id=$tournament_id&tab=matches");
    exit();
}

// Handle Resyncing / Recalculating All Standings from Scratch (Win=3, Draw=2, Lose=1)
if (isset($_GET['resync_standings'])) {
    $conn->query("UPDATE standings SET played = 0, won = 0, drawn = 0, lost = 0, goals_for = 0, goals_against = 0, points = 0 WHERE tournament_id = $tournament_id");

    $matches_query = $conn->query("SELECT * FROM matches WHERE tournament_id = $tournament_id AND match_status = 'Finished'");
    if ($matches_query && $matches_query->num_rows > 0) {
        while ($match = $matches_query->fetch_assoc()) {
            $home = $conn->real_escape_string($match['home_team']);
            $away = $conn->real_escape_string($match['away_team']);
            $home_score = intval($match['home_score']);
            $away_score = intval($match['away_score']);

            $home_win = ($home_score > $away_score) ? 1 : 0;
            $away_win = ($away_score > $home_score) ? 1 : 0;
            $draw = ($home_score == $away_score) ? 1 : 0;
            $home_loss = ($home_score < $away_score) ? 1 : 0;
            $away_loss = ($away_score < $home_score) ? 1 : 0;

            // Win=3, Draw=2, Lose=1
            $home_pts = ($home_win * 3) + ($draw * 2) + ($home_loss * 1);
            $away_pts = ($away_win * 3) + ($draw * 2) + ($away_loss * 1);

            $conn->query("UPDATE standings SET played = played + 1, won = won + $home_win, drawn = drawn + $draw, lost = lost + $home_loss, goals_for = goals_for + $home_score, goals_against = goals_against + $away_score, points = points + $home_pts WHERE tournament_id = $tournament_id AND team_name = '$home'");
            $conn->query("UPDATE standings SET played = played + 1, won = won + $away_win, drawn = drawn + $draw, lost = lost + $away_loss, goals_for = goals_for + $away_score, goals_against = goals_against + $home_score, points = points + $away_pts WHERE tournament_id = $tournament_id AND team_name = '$away'");
        }
    }
    header("Location: tournament_details.php?id=$tournament_id&tab=overview");
    exit();
}

// Handle Updating Match Scores & Comprehensive Stats (Win=3, Draw=2, Lose=1)
if ($_SERVER["REQUEST_METHOD"] == "POST" && isset($_POST['update_score'])) {
    $match_id = intval($_POST['match_id']);
    $home_score = intval($_POST['home_score']);
    $away_score = intval($_POST['away_score']);
    $status = $conn->real_escape_string($_POST['match_status']);

    $m_res = $conn->query("SELECT * FROM matches WHERE id = $match_id");
    $match_data = $m_res->fetch_assoc();

    if ($match_data) {
        $home = $conn->real_escape_string($match_data['home_team']);
        $away = $conn->real_escape_string($match_data['away_team']);
        $old_status = $match_data['match_status'];

        if ($old_status == 'Finished') {
            $ohs = intval($match_data['home_score']);
            $oas = intval($match_data['away_score']);
            $old_hw = ($ohs > $oas) ? 1 : 0;
            $old_aw = ($ohs < $oas) ? 1 : 0;
            $old_d  = ($ohs == $oas) ? 1 : 0;
            $old_hl = ($ohs < $oas) ? 1 : 0;
            $old_al = ($ohs > $oas) ? 1 : 0;
            
            // Win=3, Draw=2, Lose=1
            $old_hp = ($old_hw * 3) + ($old_d * 2) + ($old_hl * 1);
            $old_ap = ($old_aw * 3) + ($old_d * 2) + ($old_al * 1);

            $conn->query("UPDATE standings SET played = played - 1, won = won - $old_hw, drawn = drawn - $old_d, lost = lost - $old_hl, goals_for = goals_for - $ohs, goals_against = goals_against - $oas, points = points - $old_hp WHERE tournament_id = $tournament_id AND team_name = '$home'");
            $conn->query("UPDATE standings SET played = played - 1, won = won - $old_aw, drawn = drawn - $old_d, lost = lost - $old_al, goals_for = goals_for - $oas, goals_against = goals_against - $ohs, points = points - $old_ap WHERE tournament_id = $tournament_id AND team_name = '$away'");
        }

        $conn->query("UPDATE matches SET home_score = $home_score, away_score = $away_score, match_status = '$status' WHERE id = $match_id");

        if ($status == 'Finished') {
            $home_win = ($home_score > $away_score) ? 1 : 0;
            $away_win = ($away_score > $home_score) ? 1 : 0;
            $draw = ($home_score == $away_score) ? 1 : 0;
            $home_loss = ($home_score < $away_score) ? 1 : 0;
            $away_loss = ($away_score < $home_score) ? 1 : 0;

            // Win=3, Draw=2, Lose=1
            $home_pts = ($home_win * 3) + ($draw * 2) + ($home_loss * 1);
            $away_pts = ($away_win * 3) + ($draw * 2) + ($away_loss * 1);

            $conn->query("UPDATE standings SET played = played + 1, won = won + $home_win, drawn = drawn + $draw, lost = lost + $home_loss, goals_for = goals_for + $home_score, goals_against = goals_against + $away_score, points = points + $home_pts WHERE tournament_id = $tournament_id AND team_name = '$home'");
            $conn->query("UPDATE standings SET played = played + 1, won = won + $away_win, drawn = drawn + $draw, lost = lost + $away_loss, goals_for = goals_for + $away_score, goals_against = goals_against + $home_score, points = points + $away_pts WHERE tournament_id = $tournament_id AND team_name = '$away'");
        }
    }
    $message = "Match score & comprehensive standings updated!";
}

$groups_data = [];
$g_query = $conn->query("SELECT tg.id as group_id, tg.group_name, tr.round_name, gt.team_name, c.location FROM tournament_groups tg JOIN tournament_rounds tr ON tg.round_id = tr.id LEFT JOIN group_teams gt ON tg.id = gt.group_id LEFT JOIN clubs c ON gt.team_name = c.club_name WHERE tg.tournament_id = $tournament_id");
while($row = $g_query->fetch_assoc()) {
    $groups_data[$row['group_id']]['name'] = $row['group_name'];
    $groups_data[$row['group_id']]['round'] = $row['round_name'];
    if (!empty($row['team_name'])) {
        $groups_data[$row['group_id']]['teams'][] = [
            'name' => $row['team_name'],
            'location' => $row['location'] ?? 'Home Ground'
        ];
    }
}

$gen = $tournament['birth_year'];
$div = $tournament['division'];
$available_clubs = $conn->query("SELECT * FROM clubs WHERE generations LIKE '%$gen%' AND (gender LIKE '%$div%' OR gender = 'Boys & Girls')");

$tab = isset($_GET['tab']) ? $_GET['tab'] : 'overview';
?>
<!DOCTYPE html>
<html lang="en" class="h-full">
<head>
    <meta charset="UTF-8">
    <title>Manage <?php echo htmlspecialchars($tournament['name']); ?> - Challenger's</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
        .gold-gradient-text { background: linear-gradient(135deg, #FFF6BD 0%, #D4AF37 50%, #996515 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .gold-glow { box-shadow: 0 0 20px rgba(212, 175, 55, 0.1); }
    </style>
    <script>
        const groupsData = <?php echo json_encode($groups_data); ?>;

        function updateGroupTeams() {
            const groupId = document.getElementById('matchGroupSelect').value;
            const homeSelect = document.getElementById('homeTeamSelect');
            const awaySelect = document.getElementById('awayTeamSelect');

            homeSelect.innerHTML = '<option value="">-- Choose Home Team --</option>';
            awaySelect.innerHTML = '<option value="">-- Choose Away Team --</option>';

            if (groupsData[groupId] && groupsData[groupId].teams) {
                groupsData[groupId].teams.forEach(team => {
                    let opt1 = document.createElement('option');
                    opt1.value = team.name;
                    opt1.setAttribute('data-location', team.location);
                    opt1.text = team.name;
                    homeSelect.appendChild(opt1);

                    let opt2 = document.createElement('option');
                    opt2.value = team.name;
                    opt2.text = team.name;
                    awaySelect.appendChild(opt2);
                });
            }
        }

        function updateMatchLocation() {
            const homeSelect = document.getElementById('homeTeamSelect');
            const selectedOption = homeSelect.options[homeSelect.selectedIndex];
            const location = selectedOption.getAttribute('data-location') || 'Home Ground';
            document.getElementById('matchLocationInput').value = location;
        }

        function openEditRoundModal(id, name) {
            document.getElementById('editRoundId').value = id;
            document.getElementById('editRoundNameInput').value = name;
            document.getElementById('editRoundModal').classList.remove('hidden');
            document.getElementById('editRoundModal').classList.add('flex');
        }
        function closeEditRoundModal() {
            document.getElementById('editRoundModal').classList.add('hidden');
            document.getElementById('editRoundModal').classList.remove('flex');
        }

        function openEditGroupModal(id, name) {
            document.getElementById('editGroupId').value = id;
            document.getElementById('editGroupNameInput').value = name;
            document.getElementById('editGroupModal').classList.remove('hidden');
            document.getElementById('editGroupModal').classList.add('flex');
        }
        function closeEditGroupModal() {
            document.getElementById('editGroupModal').classList.add('hidden');
            document.getElementById('editGroupModal').classList.remove('flex');
        }

        function openViewGroupModal(groupName, roundName, htmlContent) {
            document.getElementById('viewGroupTitle').innerText = roundName + ' - ' + groupName;
            document.getElementById('viewGroupTableBody').innerHTML = htmlContent;
            document.getElementById('viewGroupModal').classList.remove('hidden');
            document.getElementById('viewGroupModal').classList.add('flex');
        }
        function closeViewGroupModal() {
            document.getElementById('viewGroupModal').classList.add('hidden');
            document.getElementById('viewGroupModal').classList.remove('flex');
        }

        function openEditMatchModal(m) {
            document.getElementById('editMatchId').value = m.id;
            document.getElementById('editMatchStage').value = m.stage;
            document.getElementById('editMatchHome').value = m.home_team;
            document.getElementById('editMatchAway').value = m.away_team;
            document.getElementById('editMatchLocation').value = m.location;
            document.getElementById('editMatchDate').value = m.match_date.replace(' ', 'T');
            document.getElementById('editMatchModal').classList.remove('hidden');
            document.getElementById('editMatchModal').classList.add('flex');
        }
        function closeEditMatchModal() {
            document.getElementById('editMatchModal').classList.add('hidden');
            document.getElementById('editMatchModal').classList.remove('flex');
        }
    </script>
</head>
<body class="h-full bg-neutral-950 text-neutral-100 flex font-sans antialiased">

    <!-- SIDEBAR -->
    <aside class="w-64 bg-neutral-900 border-r border-neutral-800 flex flex-col justify-between hidden md:flex">
        <div class="p-6">
            <div class="flex items-center space-x-3 mb-8">
                <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-500/20 to-neutral-900 border border-yellow-500/40 flex items-center justify-center text-yellow-500 font-bold">C</div>
                <div>
                    <h2 class="text-lg font-bold tracking-wider gold-gradient-text uppercase">Challenger's</h2>
                    <p class="text-[10px] text-neutral-400 uppercase">Management</p>
                </div>
            </div>
            <nav class="space-y-1">
                <a href="tournaments.php" class="flex items-center space-x-3 px-4 py-3 rounded-xl text-neutral-400 hover:text-neutral-100 text-sm mb-4">← Back to Tournaments</a>
                <a href="tournament_details.php?id=<?php echo $tournament_id; ?>&tab=overview" class="flex items-center space-x-3 px-4 py-3 rounded-xl text-xs font-semibold uppercase transition-all <?php echo ($tab == 'overview') ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' : 'text-neutral-400 hover:text-white'; ?>">🏆 Rounds & Standings</a>
                <a href="tournament_details.php?id=<?php echo $tournament_id; ?>&tab=matches" class="flex items-center space-x-3 px-4 py-3 rounded-xl text-xs font-semibold uppercase transition-all <?php echo ($tab == 'matches') ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' : 'text-neutral-400 hover:text-white'; ?>">⚽ All Matches</a>
            </nav>
        </div>
        <div class="p-4 border-t border-neutral-800 flex flex-col gap-2">
            <a href="tournament_details.php?id=<?php echo $tournament_id; ?>&tab=overview&resync_standings=1" onclick="return confirm('Recalculate and resync all group standings from existing finished matches?');" class="px-3 py-2 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 text-center font-bold rounded-xl text-xs uppercase">🔄 Resync Standings</a>
            <a href="dashboard.php" class="flex items-center justify-center space-x-3 px-4 py-2 rounded-xl text-neutral-400 hover:bg-neutral-800 text-xs">Dashboard</a>
        </div>
    </aside>

    <!-- MAIN CONTENT -->
    <main class="flex-1 flex flex-col h-full overflow-y-auto p-8 space-y-8">
        
        <!-- Header Banner -->
        <div class="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 gold-glow flex flex-wrap items-center justify-between gap-4">
            <div>
                <span class="inline-block px-3 py-1 bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 text-[10px] font-bold rounded-full uppercase tracking-wider mb-2">
                    <?php echo htmlspecialchars($tournament['division']); ?> Division • Category: <?php echo htmlspecialchars($tournament['birth_year']); ?>
                </span>
                <h1 class="text-2xl font-extrabold text-neutral-100"><?php echo htmlspecialchars($tournament['name']); ?></h1>
            </div>
            <div class="flex items-center space-x-3">
                <?php if($tab == 'overview'): ?>
                    <button onclick="openRoundModal()" class="px-4 py-2 bg-neutral-800 hover:bg-neutral-700 text-yellow-400 border border-yellow-500/30 font-bold rounded-xl text-xs uppercase tracking-wider">+ Create Round & Groups</button>
                <?php endif; ?>
                <button onclick="openMatchModal()" class="px-4 py-2 bg-gradient-to-r from-yellow-600 to-yellow-500 text-neutral-950 font-bold rounded-xl text-xs uppercase tracking-wider shadow-lg">+ Schedule Match</button>
            </div>
        </div>

        <?php if (!empty($message)): ?>
            <div class="p-4 bg-green-950/50 border border-green-500/50 text-green-300 rounded-xl text-xs"><?php echo $message; ?></div>
        <?php endif; ?>

        <?php if ($tab == 'overview'): ?>
            <!-- OVERVIEW TAB -->
            <div class="space-y-8">
                <?php  
                $rounds_res = $conn->query("SELECT * FROM tournament_rounds WHERE tournament_id = $tournament_id");
                if ($rounds_res->num_rows > 0):
                    while($rnd = $rounds_res->fetch_assoc()):
                        $rid = $rnd['id'];
                ?>
                        <div class="bg-neutral-900/60 border border-neutral-800 rounded-2xl p-6 space-y-4">
                            <div class="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-neutral-800">
                                <div>
                                    <h2 class="text-lg font-extrabold text-yellow-400 uppercase tracking-wide"><?php echo htmlspecialchars($rnd['round_name']); ?></h2>
                                    <p class="text-[10px] text-neutral-400">Contains <?php echo $rnd['group_count']; ?> Groups</p>
                                </div>
                                <div class="flex items-center space-x-2">
                                    <a href="tournament_details.php?id=<?php echo $tournament_id; ?>&tab=overview&generate_round_fixtures=<?php echo $rid; ?>" onclick="return confirm('Generate Home & Away fixtures for all groups in this round?');" class="px-3 py-1 bg-yellow-500 text-neutral-950 text-xs font-bold rounded-lg uppercase">⚡ Generate All Group Fixtures</a>
                                    <button onclick="openEditRoundModal(<?php echo $rid; ?>, '<?php echo htmlspecialchars($rnd['round_name'], ENT_QUOTES); ?>')" class="px-3 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-semibold rounded-lg">Edit Round</button>
                                    <a href="tournament_details.php?id=<?php echo $tournament_id; ?>&tab=overview&delete_round=<?php echo $rid; ?>" onclick="return confirm('Delete this round and all its groups?');" class="px-3 py-1 bg-red-950/40 hover:bg-red-950 text-red-400 border border-red-500/20 text-xs font-semibold rounded-lg">Delete Round</a>
                                </div>
                            </div>

                            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                <?php  
                                $groups_in_round = $conn->query("SELECT * FROM tournament_groups WHERE round_id = $rid");
                                while($g = $groups_in_round->fetch_assoc()):
                                    $gid = $g['id'];
                                    
                                    $teams_modal_query = $conn->query("SELECT gt.team_name, c.logo_url, s.played, s.won, s.drawn, s.lost, s.goals_for, s.goals_against, s.points 
                                                                       FROM group_teams gt 
                                                                       LEFT JOIN clubs c ON gt.team_name = c.club_name 
                                                                       LEFT JOIN standings s ON gt.team_name = s.team_name AND s.tournament_id = $tournament_id 
                                                                       WHERE gt.group_id = $gid 
                                                                       ORDER BY s.points DESC, (s.goals_for - s.goals_against) DESC, s.won DESC");
                                    $modal_rows_html = "";
                                    if ($teams_modal_query->num_rows > 0) {
                                        while($tm = $teams_modal_query->fetch_assoc()) {
                                            $logo = !empty($tm['logo_url']) ? $tm['logo_url'] : 'https://via.placeholder.com/40';
                                            $gd = intval($tm['goals_for']) - intval($tm['goals_against']);
                                            $gd_disp = ($gd > 0) ? '+' . $gd : $gd;
                                            $modal_rows_html .= '<tr class="hover:bg-neutral-800/40">';
                                            $modal_rows_html .= '<td class="p-3 flex items-center space-x-3"><div class="w-6 h-6 rounded bg-neutral-950 border border-yellow-500/30 overflow-hidden flex-shrink-0"><img src="' . htmlspecialchars($logo) . '" class="w-full h-full object-cover"></div><span class="font-bold text-neutral-200">' . htmlspecialchars($tm['team_name']) . '</span></td>';
                                            $modal_rows_html .= '<td class="p-3 text-center text-neutral-300">' . intval($tm['played']) . '</td>';
                                            $modal_rows_html .= '<td class="p-3 text-center text-neutral-300">' . intval($tm['won']) . '</td>';
                                            $modal_rows_html .= '<td class="p-3 text-center text-neutral-300">' . intval($tm['drawn']) . '</td>';
                                            $modal_rows_html .= '<td class="p-3 text-center text-neutral-300">' . intval($tm['lost']) . '</td>';
                                            $modal_rows_html .= '<td class="p-3 text-center text-neutral-300">' . intval($tm['goals_for']) . '</td>';
                                            $modal_rows_html .= '<td class="p-3 text-center text-neutral-300">' . intval($tm['goals_against']) . '</td>';
                                            $modal_rows_html .= '<td class="p-3 text-center font-semibold text-neutral-300">' . $gd_disp . '</td>';
                                            $modal_rows_html .= '<td class="p-3 text-center font-bold text-yellow-400 text-sm">' . intval($tm['points']) . '</td>';
                                            $modal_rows_html .= '</tr>';
                                        }
                                    } else {
                                        $modal_rows_html = '<tr><td colspan="9" class="p-6 text-center text-neutral-500 italic">No teams assigned to this group yet.</td></tr>';
                                    }
                                ?>
                                    <div class="bg-neutral-900 border border-neutral-800 rounded-xl p-4 gold-glow flex flex-col justify-between">
                                        <div>
                                            <div class="flex items-center justify-between mb-3 pb-2 border-b border-neutral-800">
                                                <div class="flex items-center space-x-2">
                                                    <h4 class="text-sm font-bold text-neutral-200"><?php echo htmlspecialchars($g['group_name']); ?></h4>
                                                    <button onclick="openEditGroupModal(<?php echo $gid; ?>, '<?php echo htmlspecialchars($g['group_name'], ENT_QUOTES); ?>')" class="text-neutral-400 hover:text-yellow-400 text-[10px]" title="Edit Group Name">⚙️</button>
                                                </div>
                                                <div class="flex items-center space-x-1">
                                                    <button onclick='openViewGroupModal("<?php echo htmlspecialchars($g['group_name'], ENT_QUOTES); ?>", "<?php echo htmlspecialchars($rnd['round_name'], ENT_QUOTES); ?>", <?php echo json_encode($modal_rows_html); ?>)' class="px-2 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-[10px] font-semibold rounded-lg">👁️ View</button>
                                                    <button onclick="openAddTeamModal(<?php echo $gid; ?>, '<?php echo htmlspecialchars($rnd['round_name'] . ' - ' . $g['group_name']); ?>')" class="px-2 py-1 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 text-[10px] font-semibold rounded-lg">+ Team</button>
                                                    <a href="tournament_details.php?id=<?php echo $tournament_id; ?>&tab=overview&delete_group=<?php echo $gid; ?>" onclick="return confirm('Delete this group?');" class="px-2 py-1 bg-red-950/40 hover:bg-red-950 text-red-400 text-[10px] font-semibold rounded-lg" title="Delete Group">✕</a>
                                                </div>
                                            </div>

                                            <div class="overflow-x-auto">
                                                <table class="w-full text-left border-collapse">
                                                    <thead>
                                                        <tr class="bg-neutral-950 text-neutral-400 text-[8px] uppercase tracking-wider border-b border-neutral-800">
                                                            <th class="p-2">Team</th>
                                                            <th class="p-2 text-center">P</th>
                                                            <th class="p-2 text-center">W</th>
                                                            <th class="p-2 text-center">D</th>
                                                            <th class="p-2 text-center">L</th>
                                                            <th class="p-2 text-center">GF</th>
                                                            <th class="p-2 text-center">GA</th>
                                                            <th class="p-2 text-center">GD</th>
                                                            <th class="p-2 text-center text-yellow-400 font-bold">Pts</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody class="divide-y divide-neutral-800 text-[11px]">
                                                        <?php
                                                        $teams_in_group = $conn->query("SELECT gt.team_name, c.logo_url, s.played, s.won, s.drawn, s.lost, s.goals_for, s.goals_against, s.points 
                                                                                        FROM group_teams gt 
                                                                                        LEFT JOIN clubs c ON gt.team_name = c.club_name 
                                                                                        LEFT JOIN standings s ON gt.team_name = s.team_name AND s.tournament_id = $tournament_id 
                                                                                        WHERE gt.group_id = $gid 
                                                                                        ORDER BY s.points DESC, (s.goals_for - s.goals_against) DESC, s.won DESC");
                                                        if ($teams_in_group->num_rows > 0) {
                                                            while($t = $teams_in_group->fetch_assoc()) {
                                                                $logo = !empty($t['logo_url']) ? $t['logo_url'] : 'https://via.placeholder.com/40';
                                                                $gd = intval($t['goals_for']) - intval($t['goals_against']);
                                                                $gd_display = ($gd > 0) ? '+' . $gd : $gd;
                                                                echo '<tr class="hover:bg-neutral-800/40">';
                                                                echo '<td class="p-2 flex items-center space-x-2">';
                                                                echo '<div class="w-5 h-5 rounded bg-neutral-950 border border-yellow-500/30 overflow-hidden flex-shrink-0"><img src="' . htmlspecialchars($logo) . '" class="w-full h-full object-cover"></div>';
                                                                echo '<span class="font-bold text-neutral-200 truncate">' . htmlspecialchars($t['team_name']) . '</span>';
                                                                echo '</td>';
                                                                echo '<td class="p-2 text-center text-neutral-300">' . intval($t['played']) . '</td>';
                                                                echo '<td class="p-2 text-center text-neutral-300">' . intval($t['won']) . '</td>';
                                                                echo '<td class="p-2 text-center text-neutral-300">' . intval($t['drawn']) . '</td>';
                                                                echo '<td class="p-2 text-center text-neutral-300">' . intval($t['lost']) . '</td>';
                                                                echo '<td class="p-2 text-center text-neutral-300">' . intval($t['goals_for']) . '</td>';
                                                                echo '<td class="p-2 text-center text-neutral-300">' . intval($t['goals_against']) . '</td>';
                                                                echo '<td class="p-2 text-center text-neutral-300 font-semibold">' . $gd_display . '</td>';
                                                                echo '<td class="p-2 text-center font-bold text-yellow-400 text-xs">' . intval($t['points']) . '</td>';
                                                                echo '</tr>';
                                                            }
                                                        } else {
                                                            echo '<tr><td colspan="9" class="p-3 text-center text-neutral-500 italic text-[10px]">No teams assigned yet.</td></tr>';
                                                        }
                                                        ?>
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    </div>
                                <?php endwhile; ?>
                            </div>
                        </div>
                <?php  
                    endwhile; 
                else: 
                ?>
                    <div class="text-center py-12 bg-neutral-900 border border-neutral-800 rounded-2xl">
                        <p class="text-neutral-500 text-xs mb-4">No rounds or groups created yet for this tournament.</p>
                        <button onclick="openRoundModal()" class="px-4 py-2 bg-yellow-500 text-neutral-950 font-bold text-xs uppercase rounded-xl">+ Create First Round</button>
                    </div>
                <?php endif; ?>
            </div>
        <?php else: ?>
            <!-- MATCHES TAB -->
            <div class="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden gold-glow">
                <div class="p-6 border-b border-neutral-800">
                    <h3 class="text-sm font-bold uppercase tracking-wider text-neutral-200">⚽ All Tournament Matches</h3>
                </div>
                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse">
                        <thead>
                            <tr class="bg-neutral-950 text-neutral-400 text-[10px] uppercase tracking-wider border-b border-neutral-800">
                                <th class="p-4">Round / Stage / Date</th>
                                <th class="p-4">Home Team</th>
                                <th class="p-4 text-center">Score</th>
                                <th class="p-4">Away Team</th>
                                <th class="p-4">Status</th>
                                <th class="p-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-neutral-800 text-xs">
                            <?php  
                            $matches_result = $conn->query("SELECT m.*, 
                                                                    c_home.logo_url as home_logo, 
                                                                    c_away.logo_url as away_logo 
                                                              FROM matches m 
                                                              LEFT JOIN clubs c_home ON m.home_team = c_home.club_name 
                                                              LEFT JOIN clubs c_away ON m.away_team = c_away.club_name 
                                                              WHERE m.tournament_id = $tournament_id 
                                                              ORDER BY m.match_date ASC");
                            if ($matches_result->num_rows > 0): 
                                while($m = $matches_result->fetch_assoc()): 
                                    $h_logo = !empty($m['home_logo']) ? $m['home_logo'] : 'https://via.placeholder.com/40';
                                    $a_logo = !empty($m['away_logo']) ? $m['away_logo'] : 'https://via.placeholder.com/40';
                            ?>
                                    <tr class="hover:bg-neutral-800/40">
                                        <td class="p-4">
                                            <span class="text-yellow-400 font-semibold block"><?php echo htmlspecialchars($m['stage']); ?></span>
                                            <span class="text-neutral-400 text-[10px] block"><?php echo date('M d, Y - H:i', strtotime($m['match_date'])); ?></span>
                                            <span class="text-neutral-500 text-[10px]">📍 <?php echo htmlspecialchars($m['location'] ?? 'Home Ground'); ?></span>
                                        </td>
                                        <td class="p-4">
                                            <div class="flex items-center space-x-3">
                                                <div class="w-8 h-8 rounded-lg bg-neutral-950 border border-yellow-500/30 overflow-hidden flex-shrink-0"><img src="<?php echo htmlspecialchars($h_logo); ?>" class="w-full h-full object-cover"></div>
                                                <span class="font-bold text-neutral-200"><?php echo htmlspecialchars($m['home_team']); ?></span>
                                            </div>
                                        </td>
                                        <td class="p-4 text-center font-extrabold text-yellow-400 text-sm">
                                            <?php echo ($m['match_status'] == 'Scheduled') ? 'vs' : $m['home_score'] . ' - ' . $m['away_score']; ?>
                                        </td>
                                        <td class="p-4">
                                            <div class="flex items-center space-x-3">
                                                <div class="w-8 h-8 rounded-lg bg-neutral-950 border border-yellow-500/30 overflow-hidden flex-shrink-0"><img src="<?php echo htmlspecialchars($a_logo); ?>" class="w-full h-full object-cover"></div>
                                                <span class="font-bold text-neutral-200"><?php echo htmlspecialchars($m['away_team']); ?></span>
                                            </div>
                                        </td>
                                        <td class="p-4">
                                            <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase 
                                                <?php  
                                                    if($m['match_status']=='Live') echo 'bg-red-950 text-red-400 border border-red-500/30';
                                                    elseif($m['match_status']=='Finished') echo 'bg-green-950 text-green-400 border border-green-500/30';
                                                    else echo 'bg-neutral-800 text-neutral-300';
                                                ?>">
                                                <?php echo $m['match_status']; ?>
                                            </span>
                                        </td>
                                        <td class="p-4 text-right space-x-2">
                                            <button onclick='openScoreModal(<?php echo json_encode($m); ?>)' class="text-yellow-500 hover:text-yellow-400 font-semibold">Score</button>
                                            <button onclick='openEditMatchModal(<?php echo json_encode($m); ?>)' class="text-neutral-300 hover:text-white font-semibold">Edit</button>
                                            <a href="tournament_details.php?id=<?php echo $tournament_id; ?>&tab=matches&delete_match=<?php echo $m['id']; ?>" onclick="return confirm('Delete this match fixture?');" class="text-red-400 hover:text-red-300 font-semibold">Delete</a>
                                        </td>
                                    </tr>
                            <?php  
                                endwhile; 
                            else: 
                            ?>
                                <tr><td colspan="6" class="p-8 text-center text-neutral-500">No match fixtures scheduled yet.</td></tr>
                            <?php endif; ?>
                        </tbody>
                    </table>
                </div>
            </div>
        <?php endif; ?>

    </main>

    <!-- VIEW GROUP MODAL -->
    <div id="viewGroupModal" class="fixed inset-0 bg-neutral-950/80 backdrop-blur-sm hidden items-center justify-center z-50 p-4">
        <div class="bg-neutral-900 border border-yellow-600/30 rounded-2xl w-full max-w-3xl p-6 gold-glow space-y-6">
            <div class="flex items-center justify-between pb-3 border-b border-neutral-800">
                <h3 id="viewGroupTitle" class="text-lg font-bold text-yellow-400 uppercase">Group Details</h3>
                <button onclick="closeViewGroupModal()" class="text-neutral-400 hover:text-white">✕</button>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse">
                    <thead>
                        <tr class="bg-neutral-950 text-neutral-400 text-[10px] uppercase tracking-wider border-b border-neutral-800">
                            <th class="p-3">Team</th>
                            <th class="p-3 text-center">P</th>
                            <th class="p-3 text-center">W</th>
                            <th class="p-3 text-center">D</th>
                            <th class="p-3 text-center">L</th>
                            <th class="p-3 text-center">GF</th>
                            <th class="p-3 text-center">GA</th>
                            <th class="p-3 text-center">GD</th>
                            <th class="p-3 text-center text-yellow-400 font-bold">Pts</th>
                        </tr>
                    </thead>
                    <tbody id="viewGroupTableBody" class="divide-y divide-neutral-800 text-xs">
                        <!-- Populated dynamically via JS -->
                    </tbody>
                </table>
            </div>
            <div class="flex justify-end pt-2">
                <button type="button" onclick="closeViewGroupModal()" class="px-4 py-2 bg-neutral-800 text-xs font-bold rounded-xl text-neutral-300 uppercase">Close</button>
            </div>
        </div>
    </div>

    <!-- CREATE ROUND MODAL -->
    <div id="roundModal" class="fixed inset-0 bg-neutral-950/80 backdrop-blur-sm hidden items-center justify-center z-50 p-4">
        <div class="bg-neutral-900 border border-yellow-600/30 rounded-2xl w-full max-w-md p-6 gold-glow">
            <div class="flex items-center justify-between mb-4 pb-2 border-b border-neutral-800">
                <h3 class="text-lg font-bold text-neutral-100 uppercase">Create Round & Groups</h3>
                <button onclick="closeRoundModal()" class="text-neutral-400 hover:text-white">✕</button>
            </div>
            <form method="POST" class="space-y-4">
                <div>
                    <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Round Name</label>
                    <input type="text" name="round_name" required placeholder="e.g. Primary Round, Round of 32" class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Number of Groups</label>
                    <input type="number" name="group_count" min="1" max="32" value="4" required class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                </div>
                <div class="flex justify-end space-x-3 pt-2">
                    <button type="button" onclick="closeRoundModal()" class="px-4 py-2 bg-neutral-800 text-xs font-bold rounded-xl text-neutral-300 uppercase">Cancel</button>
                    <button type="submit" name="create_round_groups" class="px-4 py-2 bg-yellow-500 hover:bg-yellow-400 text-neutral-950 font-bold text-xs rounded-xl uppercase">Create Groups</button>
                </div>
            </form>
        </div>
    </div>

    <!-- EDIT ROUND MODAL -->
    <div id="editRoundModal" class="fixed inset-0 bg-neutral-950/80 backdrop-blur-sm hidden items-center justify-center z-50 p-4">
        <div class="bg-neutral-900 border border-yellow-600/30 rounded-2xl w-full max-w-md p-6 gold-glow">
            <div class="flex items-center justify-between mb-4 pb-2 border-b border-neutral-800">
                <h3 class="text-lg font-bold text-neutral-100 uppercase">Edit Round Name</h3>
                <button onclick="closeEditRoundModal()" class="text-neutral-400 hover:text-white">✕</button>
            </div>
            <form method="POST" class="space-y-4">
                <input type="hidden" name="round_id" id="editRoundId">
                <div>
                    <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Round Name</label>
                    <input type="text" name="round_name" id="editRoundNameInput" required class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                </div>
                <div class="flex justify-end space-x-3 pt-2">
                    <button type="button" onclick="closeEditRoundModal()" class="px-4 py-2 bg-neutral-800 text-xs font-bold rounded-xl text-neutral-300 uppercase">Cancel</button>
                    <button type="submit" name="edit_round" class="px-4 py-2 bg-yellow-500 hover:bg-yellow-400 text-neutral-950 font-bold text-xs rounded-xl uppercase">Update Round</button>
                </div>
            </form>
        </div>
    </div>

    <!-- EDIT GROUP MODAL -->
    <div id="editGroupModal" class="fixed inset-0 bg-neutral-950/80 backdrop-blur-sm hidden items-center justify-center z-50 p-4">
        <div class="bg-neutral-900 border border-yellow-600/30 rounded-2xl w-full max-w-md p-6 gold-glow">
            <div class="flex items-center justify-between mb-4 pb-2 border-b border-neutral-800">
                <h3 class="text-lg font-bold text-neutral-100 uppercase">Edit Group Name</h3>
                <button onclick="closeEditGroupModal()" class="text-neutral-400 hover:text-white">✕</button>
            </div>
            <form method="POST" class="space-y-4">
                <input type="hidden" name="group_id" id="editGroupId">
                <div>
                    <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Group Name</label>
                    <input type="text" name="group_name" id="editGroupNameInput" required class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                </div>
                <div class="flex justify-end space-x-3 pt-2">
                    <button type="button" onclick="closeEditGroupModal()" class="px-4 py-2 bg-neutral-800 text-xs font-bold rounded-xl text-neutral-300 uppercase">Cancel</button>
                    <button type="submit" name="edit_group" class="px-4 py-2 bg-yellow-500 hover:bg-yellow-400 text-neutral-950 font-bold text-xs rounded-xl uppercase">Update Group</button>
                </div>
            </form>
        </div>
    </div>

    <!-- ADD TEAM TO GROUP MODAL -->
    <div id="addTeamModal" class="fixed inset-0 bg-neutral-950/80 backdrop-blur-sm hidden items-center justify-center z-50 p-4">
        <div class="bg-neutral-900 border border-yellow-600/30 rounded-2xl w-full max-w-md p-6 gold-glow">
            <div class="flex items-center justify-between mb-4 pb-2 border-b border-neutral-800">
                <h3 id="addTeamTitle" class="text-lg font-bold text-neutral-100 uppercase">Add Team to Group</h3>
                <button onclick="closeAddTeamModal()" class="text-neutral-400 hover:text-white">✕</button>
            </div>
            <form method="POST" class="space-y-4">
                <input type="hidden" name="group_id" id="modalGroupId">
                <div>
                    <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Select Club / Team</label>
                    <select name="team_name" required class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                        <option value="">-- Choose Club --</option>
                        <?php  
                        if ($available_clubs->num_rows > 0) {
                            while($ac = $available_clubs->fetch_assoc()) {
                                echo '<option value="' . htmlspecialchars($ac['club_name']) . '">' . htmlspecialchars($ac['club_name']) . ' (' . htmlspecialchars($ac['generations']) . ')</option>';
                            }
                        } else {
                            echo '<option value="" disabled>No registered clubs found for category ' . $gen . '</option>';
                        }
                        ?>
                    </select>
                </div>
                <div class="flex justify-end space-x-3 pt-2">
                    <button type="button" onclick="closeAddTeamModal()" class="px-4 py-2 bg-neutral-800 text-xs font-bold rounded-xl text-neutral-300 uppercase">Cancel</button>
                    <button type="submit" name="add_team_to_group" class="px-4 py-2 bg-yellow-500 hover:bg-yellow-400 text-neutral-950 font-bold text-xs rounded-xl uppercase">Add Team</button>
                </div>
            </form>
        </div>
    </div>

    <!-- SCHEDULE MATCH MODAL -->
    <div id="matchModal" class="fixed inset-0 bg-neutral-950/80 backdrop-blur-sm hidden items-center justify-center z-50 p-4">
        <div class="bg-neutral-900 border border-yellow-600/30 rounded-2xl w-full max-w-md p-6 gold-glow">
            <div class="flex items-center justify-between mb-4 pb-2 border-b border-neutral-800">
                <h3 class="text-lg font-bold text-neutral-100 uppercase">Schedule Tournament Match</h3>
                <button onclick="closeMatchModal()" class="text-neutral-400 hover:text-white">✕</button>
            </div>
            <form method="POST" class="space-y-4">
                <div>
                    <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Select Group</label>
                    <select id="matchGroupSelect" onchange="updateGroupTeams()" required class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                        <option value="">-- Choose Group --</option>
                        <?php  
                        $groups_dropdown = $conn->query("SELECT tg.id, tg.group_name, tr.round_name FROM tournament_groups tg JOIN tournament_rounds tr ON tg.round_id = tr.id WHERE tg.tournament_id = $tournament_id");
                        while($gd = $groups_dropdown->fetch_assoc()) {
                            echo '<option value="' . $gd['id'] . '">' . htmlspecialchars($gd['round_name'] . ' - ' . $gd['group_name']) . '</option>';
                        }
                        ?>
                    </select>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Stage Label</label>
                    <input type="text" name="stage" required placeholder="e.g. Primary Round - Group A (Leg 1)" class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                </div>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Home Team</label>
                        <select name="home_team" id="homeTeamSelect" onchange="updateMatchLocation()" required class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                            <option value="">-- Choose Group First --</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Away Team</label>
                        <select name="away_team" id="awayTeamSelect" required class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                            <option value="">-- Choose Group First --</option>
                        </select>
                    </div>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Match Location (Auto-set)</label>
                    <input type="text" name="location" id="matchLocationInput" required readonly class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-neutral-400 cursor-not-allowed">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Date & Time</label>
                    <input type="datetime-local" name="match_date" required class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                </div>
                <div class="flex justify-end space-x-3 pt-2">
                    <button type="button" onclick="closeMatchModal()" class="px-4 py-2 bg-neutral-800 text-xs font-bold rounded-xl text-neutral-300 uppercase">Cancel</button>
                    <button type="submit" name="add_match" class="px-4 py-2 bg-yellow-500 hover:bg-yellow-400 text-neutral-950 font-bold text-xs rounded-xl uppercase">Save Fixture</button>
                </div>
            </form>
        </div>
    </div>

    <!-- EDIT MATCH MODAL -->
    <div id="editMatchModal" class="fixed inset-0 bg-neutral-950/80 backdrop-blur-sm hidden items-center justify-center z-50 p-4">
        <div class="bg-neutral-900 border border-yellow-600/30 rounded-2xl w-full max-w-md p-6 gold-glow">
            <div class="flex items-center justify-between mb-4 pb-2 border-b border-neutral-800">
                <h3 class="text-lg font-bold text-neutral-100 uppercase">Edit Match Fixture</h3>
                <button onclick="closeEditMatchModal()" class="text-neutral-400 hover:text-white">✕</button>
            </div>
            <form method="POST" class="space-y-4">
                <input type="hidden" name="match_id" id="editMatchId">
                <div>
                    <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Stage / Round</label>
                    <input type="text" name="stage" id="editMatchStage" required class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                </div>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Home Team</label>
                        <input type="text" name="home_team" id="editMatchHome" required class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Away Team</label>
                        <input type="text" name="away_team" id="editMatchAway" required class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                    </div>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Location</label>
                    <input type="text" name="location" id="editMatchLocation" required class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Date & Time</label>
                    <input type="datetime-local" name="match_date" id="editMatchDate" required class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                </div>
                <div class="flex justify-end space-x-3 pt-2">
                    <button type="button" onclick="closeEditMatchModal()" class="px-4 py-2 bg-neutral-800 text-xs font-bold rounded-xl text-neutral-300 uppercase">Cancel</button>
                    <button type="submit" name="edit_match" class="px-4 py-2 bg-yellow-500 hover:bg-yellow-400 text-neutral-950 font-bold text-xs rounded-xl uppercase">Update Fixture</button>
                </div>
            </form>
        </div>
    </div>

    <!-- UPDATE SCORE MODAL -->
    <div id="scoreModal" class="fixed inset-0 bg-neutral-950/80 backdrop-blur-sm hidden items-center justify-center z-50 p-4">
        <div class="bg-neutral-900 border border-yellow-600/30 rounded-2xl w-full max-w-md p-6 gold-glow">
            <div class="flex items-center justify-between mb-4 pb-2 border-b border-neutral-800">
                <h3 id="scoreModalTitle" class="text-lg font-bold text-neutral-100 uppercase">Update Score</h3>
                <button onclick="closeScoreModal()" class="text-neutral-400 hover:text-white">✕</button>
            </div>
            <form method="POST" class="space-y-4">
                <input type="hidden" name="match_id" id="editScoreMatchId">
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label id="labelHome" class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Home</label>
                        <input type="number" name="home_score" id="editHomeScore" required class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-sm text-white">
                    </div>
                    <div>
                        <label id="labelAway" class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Away</label>
                        <input type="number" name="away_score" id="editAwayScore" required class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-sm text-white">
                    </div>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Status</label>
                    <select name="match_status" id="editStatus" class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                        <option value="Scheduled">Scheduled</option>
                        <option value="Live">Live 🔴</option>
                        <option value="Finished">Finished ✅</option>
                    </select>
                </div>
                <div class="flex justify-end space-x-3 pt-2">
                    <button type="button" onclick="closeScoreModal()" class="px-4 py-2 bg-neutral-800 text-xs font-bold rounded-xl text-neutral-300 uppercase">Cancel</button>
                    <button type="submit" name="update_score" class="px-4 py-2 bg-yellow-500 hover:bg-yellow-400 text-neutral-950 font-bold text-xs rounded-xl uppercase">Update Score & Standings</button>
                </div>
            </form>
        </div>
    </div>

    <script>
        function openRoundModal() { document.getElementById('roundModal').classList.remove('hidden'); document.getElementById('roundModal').classList.add('flex'); }
        function closeRoundModal() { document.getElementById('roundModal').classList.add('hidden'); document.getElementById('roundModal').classList.remove('flex'); }

        function openAddTeamModal(groupId, groupName) {
            document.getElementById('modalGroupId').value = groupId;
            document.getElementById('addTeamTitle').innerText = 'Add Team to ' + groupName;
            document.getElementById('addTeamModal').classList.remove('hidden');
            document.getElementById('addTeamModal').classList.add('flex');
        }
        function closeAddTeamModal() { document.getElementById('addTeamModal').classList.add('hidden'); document.getElementById('addTeamModal').classList.remove('flex'); }

        function openMatchModal() { document.getElementById('matchModal').classList.remove('hidden'); document.getElementById('matchModal').classList.add('flex'); }
        function closeMatchModal() { document.getElementById('matchModal').classList.add('hidden'); document.getElementById('matchModal').classList.remove('flex'); }

        function openScoreModal(m) {
            document.getElementById('editScoreMatchId').value = m.id;
            document.getElementById('scoreModalTitle').innerText = m.stage + ': ' + m.home_team + ' vs ' + m.away_team;
            document.getElementById('labelHome').innerText = m.home_team + ' Score';
            document.getElementById('labelAway').innerText = m.away_team + ' Score';
            document.getElementById('editHomeScore').value = m.home_score;
            document.getElementById('editAwayScore').value = m.away_score;
            document.getElementById('editStatus').value = m.match_status;
            document.getElementById('scoreModal').classList.remove('hidden');
            document.getElementById('scoreModal').classList.add('flex');
        }
        function closeScoreModal() { document.getElementById('scoreModal').classList.add('hidden'); document.getElementById('scoreModal').classList.remove('flex'); }
    </script>
</body>
</html>