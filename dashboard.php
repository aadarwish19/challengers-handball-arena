<?php
session_start();
$logged_in_user = isset($_SESSION['username']) ? $_SESSION['username'] : 'Ahmad Darwish';

$host = 'sql104.infinityfree.com';
$user = 'if0_43575069';
$password = 'wfIG5XWb5qkI';
$dbname = 'if0_43575069_challengers_db';
$conn = new mysqli($host, $user, $password, $dbname);
$conn->set_charset('utf8mb4');

$clubs_count = $conn->query("SELECT COUNT(*) as total FROM clubs")->fetch_assoc()['total'];
$tournaments_count = $conn->query("SELECT COUNT(*) as total FROM tournaments")->fetch_assoc()['total'];
$today = date('Y-m-d');
$fixtures_count = $conn->query("SELECT COUNT(*) as total FROM matches WHERE DATE(match_date) = '$today'")->fetch_assoc()['total'];
?>
<!DOCTYPE html>
<html lang="en" class="h-full">
<head>
    <meta charset="UTF-8">
    <title>Challenger's - Dashboard</title>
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
                <a href="dashboard.php" class="flex items-center space-x-3 px-4 py-3 rounded-xl bg-yellow-500/10 text-yellow-400 font-medium text-sm border border-yellow-500/20">Overview</a>
                <a href="clubs.php" class="flex items-center space-x-3 px-4 py-3 rounded-xl text-neutral-400 hover:text-neutral-100 text-sm">Clubs</a>
                <a href="tournaments.php" class="flex items-center space-x-3 px-4 py-3 rounded-xl text-neutral-400 hover:text-neutral-100 text-sm">Tournaments</a>
                <a href="fixtures.php" class="flex items-center space-x-3 px-4 py-3 rounded-xl text-neutral-400 hover:text-neutral-100 text-sm">Fixtures of the Day</a>
            </nav>
        </div>
        <div class="p-4 border-t border-neutral-800">
            <a href="index.html" class="flex items-center space-x-3 px-4 py-3 rounded-xl text-red-400 hover:bg-red-950/30 text-sm">Sign Out</a>
        </div>
    </aside>

    <!-- MAIN CONTENT -->
    <main class="flex-1 flex flex-col h-full overflow-y-auto">
        <header class="h-20 bg-neutral-900/50 border-b border-neutral-800 px-8 flex items-center justify-between backdrop-blur-md sticky top-0 z-10">
            <div>
                <h1 class="text-sm font-semibold text-neutral-400">Welcome back, Administrator</h1>
                <p class="text-xs text-yellow-500 font-medium"><?php echo date('l, F j, Y'); ?></p>
            </div>
            <div class="flex items-center space-x-3 bg-neutral-950 px-4 py-2 rounded-xl border border-neutral-800">
                <div class="w-8 h-8 rounded-lg bg-yellow-500 flex items-center justify-center text-neutral-950 font-bold text-xs"><?php echo substr($logged_in_user, 0, 1); ?></div>
                <span class="text-xs font-bold text-neutral-200"><?php echo htmlspecialchars($logged_in_user); ?></span>
            </div>
        </header>

        <div class="p-8 space-y-8">
            <div>
                <h2 class="text-xl font-extrabold text-neutral-100 uppercase tracking-wider mb-2">System Control Center</h2>
                <p class="text-xs text-neutral-400">Select a module below to manage clubs, tournament categories, or daily match schedules.</p>
            </div>

            <!-- THREE CLICKABLE CARDS -->
            <section class="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                <!-- Clubs Card -->
                <a href="clubs.php" class="bg-neutral-900 border border-neutral-800 hover:border-yellow-500/50 rounded-2xl p-6 gold-glow transition-all transform hover:-translate-y-1 block group">
                    <span class="text-[10px] uppercase tracking-wider text-yellow-500 font-bold bg-yellow-500/10 px-2.5 py-1 rounded-full border border-yellow-500/30">Academies</span>
                    <h3 class="text-2xl font-extrabold text-neutral-100 mt-4 mb-1"><?php echo $clubs_count; ?> Clubs</h3>
                    <p class="text-xs text-neutral-400">Manage registered club logos, locations, and age divisions.</p>
                    <div class="mt-6 pt-4 border-t border-neutral-800 text-xs text-yellow-500 font-semibold">Open Clubs Manager →</div>
                </a>

                <!-- Tournaments Card -->
                <a href="tournaments.php" class="bg-neutral-900 border border-neutral-800 hover:border-yellow-500/50 rounded-2xl p-6 gold-glow transition-all transform hover:-translate-y-1 block group">
                    <span class="text-[10px] uppercase tracking-wider text-yellow-500 font-bold bg-yellow-500/10 px-2.5 py-1 rounded-full border border-yellow-500/30">Brackets</span>
                    <h3 class="text-2xl font-extrabold text-neutral-100 mt-4 mb-1"><?php echo $tournaments_count; ?> Tournaments</h3>
                    <p class="text-xs text-neutral-400">Manage Boys & Girls divisions across 2014, 2012, 2010, 2008 & 1st Team.</p>
                    <div class="mt-6 pt-4 border-t border-neutral-800 text-xs text-yellow-500 font-semibold">Open Tournaments Manager →</div>
                </a>

                <!-- Fixtures Card -->
                <a href="fixtures.php" class="bg-neutral-900 border border-neutral-800 hover:border-yellow-500/50 rounded-2xl p-6 gold-glow transition-all transform hover:-translate-y-1 block group">
                    <span class="text-[10px] uppercase tracking-wider text-red-400 font-bold bg-red-950/50 px-2.5 py-1 rounded-full border border-red-500/30">Live Schedule</span>
                    <h3 class="text-2xl font-extrabold text-neutral-100 mt-4 mb-1"><?php echo $fixtures_count; ?> Matches Today</h3>
                    <p class="text-xs text-neutral-400">Track today's scheduled match fixtures, live scores, and statuses.</p>
                    <div class="mt-6 pt-4 border-t border-neutral-800 text-xs text-yellow-500 font-semibold">Open Fixtures of the Day →</div>
                </a>

            </section>
        </div>
    </main>
</body>
</html>