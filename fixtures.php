<?php
$host = 'sql104.infinityfree.com';
$user = 'if0_43575069';
$password = 'wfIG5XWb5qkI';
$dbname = 'if0_43575069_challengers_db';
$conn = new mysqli($host, $user, $password, $dbname);
$conn->set_charset('utf8mb4');

$today = date('Y-m-d');
$fixtures = $conn->query("SELECT m.*, t.name as tournament_name FROM matches m JOIN tournaments t ON m.tournament_id = t.id WHERE DATE(m.match_date) = '$today' ORDER BY m.match_date ASC");
?>
<!DOCTYPE html>
<html lang="en" class="h-full">
<head>
    <meta charset="UTF-8">
    <title>Fixtures of the Day - Challenger's</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
        .gold-gradient-text { background: linear-gradient(135deg, #FFF6BD 0%, #D4AF37 50%, #996515 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .gold-glow { box-shadow: 0 0 20px rgba(212, 175, 55, 0.1); }
    </style>
</head>
<body class="h-full bg-neutral-950 text-neutral-100 flex font-sans antialiased">
    <aside class="w-64 bg-neutral-900 border-r border-neutral-800 flex flex-col justify-between hidden md:flex">
        <div class="p-6">
            <h2 class="text-lg font-bold tracking-wider gold-gradient-text uppercase">Challenger's</h2>
            <nav class="mt-6 space-y-1">
                <a href="dashboard.php" class="flex items-center space-x-3 px-4 py-3 rounded-xl text-neutral-400 hover:text-neutral-100 text-sm">← Back to Dashboard</a>
                <a href="fixtures.php" class="flex items-center space-x-3 px-4 py-3 rounded-xl bg-yellow-500/10 text-yellow-400 font-medium text-sm border border-yellow-500/20">Fixtures of the Day</a>
            </nav>
        </div>
    </aside>
    <main class="flex-1 flex flex-col h-full overflow-y-auto p-8 space-y-6">
        <div>
            <h1 class="text-2xl font-extrabold text-neutral-100">Fixtures of the Day</h1>
            <p class="text-xs text-neutral-450">Today's schedule, live scores, and match results.</p>
        </div>

        <div class="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden gold-glow">
            <table class="w-full text-left border-collapse">
                <thead>
                    <tr class="bg-neutral-950 text-neutral-400 text-[10px] uppercase tracking-wider border-b border-neutral-800">
                        <th class="p-4">Time</th>
                        <th class="p-4">Tournament</th>
                        <th class="p-4">Home Team</th>
                        <th class="p-4 text-center">Score</th>
                        <th class="p-4">Away Team</th>
                        <th class="p-4">Status</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-neutral-800 text-xs">
                    <?php if ($fixtures->num_rows > 0): ?>
                        <?php while($m = $fixtures->fetch_assoc()): ?>
                            <tr class="hover:bg-neutral-800/40">
                                <td class="p-4 text-neutral-400"><?php echo date('H:i', strtotime($m['match_date'])); ?></td>
                                <td class="p-4 text-yellow-400 font-semibold"><?php echo htmlspecialchars($m['tournament_name']); ?></td>
                                <td class="p-4 font-bold"><?php echo htmlspecialchars($m['home_team']); ?></td>
                                <td class="p-4 text-center font-extrabold text-yellow-400"><?php echo $m['home_score']; ?> - <?php echo $m['away_score']; ?></td>
                                <td class="p-4 font-bold"><?php echo htmlspecialchars($m['away_team']); ?></td>
                                <td class="p-4">
                                    <span class="px-2.5 py-1 rounded-md text-[10px] font-bold uppercase bg-neutral-800 text-neutral-300">
                                        <?php echo $m['match_status']; ?>
                                    </span>
                                </td>
                            </tr>
                        <?php endwhile; ?>
                    <?php else: ?>
                        <tr><td colspan="6" class="p-8 text-center text-neutral-500">No match fixtures scheduled for today.</td></tr>
                    <?php endif; ?>
                </tbody>
            </table>
        </div>
    </main>
</body>
</html>