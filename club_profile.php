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

// Fetch Club Details
$club_result = $conn->query("SELECT * FROM clubs WHERE id = $club_id");
$club = $club_result->fetch_assoc();

if (!$club) {
    die("Club not found.");
}

// Selected Generation filter
$selected_gen = isset($_GET['generation']) ? $_GET['generation'] : '2014';

// Fetch Matches for this club and selected generation (matching team name or part of tournament category)
$matches_query = "SELECT m.*, t.name as tournament_name FROM matches m 
                  JOIN tournaments t ON m.tournament_id = t.id 
                  WHERE (m.home_team = '{$club['club_name']}' OR m.away_team = '{$club['club_name']}') 
                  AND t.birth_year = '$selected_gen' 
                  ORDER BY m.match_date DESC";
$matches_result = $conn->query($matches_query);

// Fetch Standings for this club in the selected generation
$standings_query = "SELECT s.*, t.name as tournament_name FROM standings s 
                    JOIN tournaments t ON s.tournament_id = t.id 
                    WHERE s.team_name = '{$club['club_name']}' 
                    AND t.birth_year = '$selected_gen'";
$standings_result = $conn->query($standings_query);
$standing = $standings_result->fetch_assoc();
?>
<!DOCTYPE html>
<html lang="en" class="h-full">
<head>
    <meta charset="UTF-8">
    <title><?php echo htmlspecialchars($club['club_name']); ?> - Profile</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
        .gold-gradient-text { background: linear-gradient(135deg, #FFF6BD 0%, #D4AF37 50%, #996515 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .gold-glow { box-shadow: 0 0 20px rgba(212, 175, 55, 0.1); }
    </style>
</head>
<body class="h-full bg-neutral-950 text-neutral-100 flex font-sans antialiased">
    
    <!-- SIDEBAR -->
    <aside class="w-64 bg-neutral-900 border-r border-neutral-800 flex flex-col justify-between hidden md:flex">
        <div class="p-6">
            <div class="flex items-center space-x-3 mb-8">
                <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-500/20 to-neutral-900 border border-yellow-500/40 flex items-center justify-center text-yellow-500 font-bold">C</div>
                <div>
                    <h2 class="text-lg font-bold tracking-wider gold-gradient-text uppercase">Challenger's</h2>
                    <p class="text-[10px] text-neutral-400 uppercase">Dashboard</p>
                </div>
            </div>
            <nav class="space-y-1">
                <a href="clubs.php" class="flex items-center space-x-3 px-4 py-3 rounded-xl text-neutral-400 hover:text-neutral-100 text-sm">← Back to Clubs</a>
            </nav>
        </div>
    </aside>

    <!-- MAIN CONTENT -->
    <main class="flex-1 flex flex-col h-full overflow-y-auto p-8 space-y-8">
        
        <!-- Club Header Banner -->
        <div class="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 gold-glow flex flex-wrap items-center justify-between gap-6">
            <div class="flex items-center space-x-6">
                <div class="w-20 h-20 rounded-2xl bg-neutral-950 border border-yellow-500/30 overflow-hidden flex-shrink-0 shadow-inner">
                    <img src="<?php echo htmlspecialchars($club['logo_url']); ?>" class="w-full h-full object-cover">
                </div>
                <div>
                    <span class="px-3 py-1 bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 text-[10px] font-bold rounded-full uppercase">
                        <?php echo htmlspecialchars($club['gender']); ?> Division
                    </span>
                    <h1 class="text-2xl font-extrabold text-neutral-100 mt-1"><?php echo htmlspecialchars($club['club_name']); ?></h1>
                    <p class="text-xs text-neutral-400 mt-0.5">📍 Location: <?php echo htmlspecialchars($club['location']); ?></p>
                </div>
            </div>

            <!-- Age Generation Selector -->
            <div>
                <label class="block text-[10px] uppercase font-bold text-neutral-400 tracking-wider mb-1.5">Select Age Category:</label>
                <div class="flex space-x-1 bg-neutral-950 p-1 rounded-xl border border-neutral-800">
                    <?php 
                    $generations = ['2014', '2012', '2010', '2008', '1st Team'];
                    foreach($generations as $gen): 
                    ?>
                        <a href="club_profile.php?id=<?php echo $club_id; ?>&generation=<?php echo urlencode($gen); ?>" class="px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-all <?php echo ($selected_gen == $gen) ? 'bg-yellow-500 text-neutral-950 shadow' : 'text-neutral-400 hover:text-white'; ?>">
                            <?php echo $gen; ?>
                        </a>
                    <?php endforeach; ?>
                </div>
            </div>
        </div>

        <!-- GENERATION STANDINGS SUMMARY -->
        <div class="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 gold-glow">
            <h3 class="text-sm font-bold uppercase tracking-wider text-neutral-200 mb-4">🏆 <?php echo $selected_gen; ?> Category Performance Summary</h3>
            <?php if ($standing): ?>
                <div class="grid grid-cols-2 md:grid-cols-5 gap-4 text-center">
                    <div class="bg-neutral-950 p-4 rounded-xl border border-neutral-800">
                        <span class="text-[10px] text-neutral-500 uppercase block mb-1">Played</span>
                        <span class="text-xl font-bold text-neutral-100"><?php echo $standing['played']; ?></span>
                    </div>
                    <div class="bg-neutral-950 p-4 rounded-xl border border-neutral-800">
                        <span class="text-[10px] text-neutral-500 uppercase block mb-1">Won</span>
                        <span class="text-xl font-bold text-green-400"><?php echo $standing['won']; ?></span>
                    </div>
                    <div class="bg-neutral-950 p-4 rounded-xl border border-neutral-800">
                        <span class="text-[10px] text-neutral-500 uppercase block mb-1">Drawn</span>
                        <span class="text-xl font-bold text-yellow-400"><?php echo $standing['drawn']; ?></span>
                    </div>
                    <div class="bg-neutral-950 p-4 rounded-xl border border-neutral-800">
                        <span class="text-[10px] text-neutral-500 uppercase block mb-1">Lost</span>
                        <span class="text-xl font-bold text-red-400"><?php echo $standing['lost']; ?></span>
                    </div>
                    <div class="bg-neutral-950 p-4 rounded-xl border border-neutral-800 col-span-2 md:col-span-1">
                        <span class="text-[10px] text-neutral-500 uppercase block mb-1">Points</span>
                        <span class="text-xl font-bold text-yellow-500"><?php echo $standing['points']; ?></span>
                    </div>
                </div>
            <?php else: ?>
                <p class="text-xs text-neutral-500 text-center py-4">No standing statistics recorded for <?php echo htmlspecialchars($club['club_name']); ?> in the <?php echo $selected_gen; ?> category yet.</p>
            <?php endif; ?>
        </div>

        <!-- MATCH RESULTS & FIXTURES FOR SELECTED GENERATION -->
        <div class="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden gold-glow">
            <div class="p-6 border-b border-neutral-800">
                <h3 class="text-sm font-bold uppercase tracking-wider text-neutral-200">⚽ Match Results & Next Fixtures (<?php echo $selected_gen; ?>)</h3>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse">
                    <thead>
                        <tr class="bg-neutral-950 text-neutral-400 text-[10px] uppercase tracking-wider border-b border-neutral-800">
                            <th class="p-4">Date / Time</th>
                            <th class="p-4">Tournament</th>
                            <th class="p-4">Home Team</th>
                            <th class="p-4 text-center">Score</th>
                            <th class="p-4">Away Team</th>
                            <th class="p-4">Status</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-neutral-800 text-xs">
                        <?php if ($matches_result->num_rows > 0): ?>
                            <?php while($m = $matches_result->fetch_assoc()): ?>
                                <tr class="hover:bg-neutral-800/40">
                                    <td class="p-4 text-neutral-400"><?php echo date('M d, Y - H:i', strtotime($m['match_date'])); ?></td>
                                    <td class="p-4 text-yellow-400 font-semibold"><?php echo htmlspecialchars($m['tournament_name']); ?></td>
                                    <td class="p-4 font-bold <?php echo ($m['home_team'] == $club['club_name']) ? 'text-yellow-400 underline' : 'text-neutral-200'; ?>">
                                        <?php echo htmlspecialchars($m['home_team']); ?>
                                    </td>
                                    <td class="p-4 text-center font-extrabold text-yellow-400">
                                        <?php echo ($m['match_status'] == 'Scheduled') ? 'vs' : $m['home_score'] . ' - ' . $m['away_score']; ?>
                                    </td>
                                    <td class="p-4 font-bold <?php echo ($m['away_team'] == $club['club_name']) ? 'text-yellow-400 underline' : 'text-neutral-200'; ?>">
                                        <?php echo htmlspecialchars($m['away_team']); ?>
                                    </td>
                                    <td class="p-4">
                                        <span class="px-2.5 py-1 rounded-md text-[10px] font-bold uppercase 
                                            <?php 
                                                if($m['match_status']=='Live') echo 'bg-red-950 text-red-400 border border-red-500/30';
                                                elseif($m['match_status']=='Finished') echo 'bg-green-950 text-green-400 border border-green-500/30';
                                                else echo 'bg-neutral-800 text-neutral-400';
                                            ?>">
                                            <?php echo $m['match_status']; ?>
                                        </span>
                                    </td>
                                </tr>
                            <?php endwhile; ?>
                        <?php else: ?>
                            <tr>
                                <td colspan="6" class="p-8 text-center text-neutral-500">No match fixtures or results found for <?php echo htmlspecialchars($club['club_name']); ?> in category <?php echo $selected_gen; ?>.</td>
                            </tr>
                        <?php endif; ?>
                    </tbody>
                </table>
            </div>
        </div>

    </main>
</body>
</html>