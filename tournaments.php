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

$msg = "";

// Handle Add Tournament
if ($_SERVER["REQUEST_METHOD"] == "POST" && isset($_POST['add_tournament'])) {
    $name = $conn->real_escape_string($_POST['name']);
    $division = $conn->real_escape_string($_POST['division']);
    $birth_year = $conn->real_escape_string($_POST['birth_year']);
    $format_type = $conn->real_escape_string($_POST['format_type']);
    $max_teams = intval($_POST['max_teams']);
    $description = $conn->real_escape_string($_POST['description']);

    $conn->query("INSERT INTO tournaments (name, division, birth_year, format_type, max_teams, current_teams, status, description) VALUES ('$name', '$division', '$birth_year', '$format_type', $max_teams, 0, 'Active', '$description')");
    $msg = "Tournament category created successfully with Group Stages!";
}

// Handle Edit Tournament
if ($_SERVER["REQUEST_METHOD"] == "POST" && isset($_POST['edit_tournament'])) {
    $id = intval($_POST['tournament_id']);
    $name = $conn->real_escape_string($_POST['name']);
    $division = $conn->real_escape_string($_POST['division']);
    $birth_year = $conn->real_escape_string($_POST['birth_year']);
    $format_type = $conn->real_escape_string($_POST['format_type']);
    $max_teams = intval($_POST['max_teams']);
    $status = $conn->real_escape_string($_POST['status']);
    $description = $conn->real_escape_string($_POST['description']);

    $conn->query("UPDATE tournaments SET name = '$name', division = '$division', birth_year = '$birth_year', format_type = '$format_type', max_teams = $max_teams, status = '$status', description = '$description' WHERE id = $id");
    $msg = "Tournament updated successfully!";
}

// Handle Delete Tournament
if (isset($_GET['delete'])) {
    $id = intval($_GET['delete']);
    $conn->query("DELETE FROM tournaments WHERE id = $id");
    $msg = "Tournament deleted successfully!";
}

// Active Filters
$active_division = isset($_GET['division']) ? $_GET['division'] : 'Boys';
$search = isset($_GET['search']) ? $conn->real_escape_string($_GET['search']) : '';

$query = "SELECT * FROM tournaments WHERE division = '$active_division'";
if (!empty($search)) {
    $query .= " AND (name LIKE '%$search%' OR birth_year LIKE '%$search%' OR format_type LIKE '%$search%')";
}
$query .= " ORDER BY id DESC";
$tournaments = $conn->query($query);
?>
<!DOCTYPE html>
<html lang="en" class="h-full">
<head>
    <meta charset="UTF-8">
    <title>Manage Tournaments - Challenger's</title>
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
                <a href="dashboard.php" class="flex items-center space-x-3 px-4 py-3 rounded-xl text-neutral-400 hover:text-neutral-100 text-sm">Overview</a>
                <a href="clubs.php" class="flex items-center space-x-3 px-4 py-3 rounded-xl text-neutral-400 hover:text-neutral-100 text-sm">Clubs</a>
                <a href="tournaments.php" class="flex items-center space-x-3 px-4 py-3 rounded-xl bg-yellow-500/10 text-yellow-400 font-medium text-sm border border-yellow-500/20">Tournaments</a>
                <a href="fixtures.php" class="flex items-center space-x-3 px-4 py-3 rounded-xl text-neutral-400 hover:text-neutral-100 text-sm">Fixtures of the Day</a>
            </nav>
        </div>
        <div class="p-4 border-t border-neutral-800">
            <a href="index.html" class="flex items-center space-x-3 px-4 py-3 rounded-xl text-red-400 hover:bg-red-950/30 text-sm">Sign Out</a>
        </div>
    </aside>

    <main class="flex-1 flex flex-col h-full overflow-y-auto p-8 space-y-6">
        
        <!-- Top Bar Header -->
        <div class="flex flex-wrap items-center justify-between gap-4">
            <div>
                <h1 class="text-2xl font-extrabold text-neutral-100">Tournament Brackets & Group Stages</h1>
                <p class="text-xs text-neutral-400">Manage age generations, group formats, and knockout stages.</p>
            </div>
            <button onclick="openAddModal()" class="px-4 py-2.5 bg-gradient-to-r from-yellow-600 to-yellow-500 text-neutral-950 font-bold rounded-xl text-xs uppercase tracking-wider shadow-lg shadow-yellow-600/25">+ Create Tournament</button>
        </div>

        <?php if($msg): ?>
            <div class="p-4 bg-green-950/50 border border-green-500/50 text-green-300 rounded-xl text-xs"><?php echo $msg; ?></div>
        <?php endif; ?>

        <!-- DIVISION TABS & SEARCH BAR -->
        <div class="flex flex-wrap items-center justify-between gap-4">
            <div class="flex space-x-2 bg-neutral-900 p-1.5 rounded-xl border border-neutral-800">
                <a href="tournaments.php?division=Boys<?php echo !empty($search)?'&search='.$search:''; ?>" class="px-4 py-1.5 rounded-lg text-xs font-bold uppercase transition-all <?php echo ($active_division == 'Boys') ? 'bg-yellow-500 text-neutral-950 shadow' : 'text-neutral-400 hover:text-neutral-200'; ?>">Boys Division</a>
                <a href="tournaments.php?division=Girls<?php echo !empty($search)?'&search='.$search:''; ?>" class="px-4 py-1.5 rounded-lg text-xs font-bold uppercase transition-all <?php echo ($active_division == 'Girls') ? 'bg-yellow-500 text-neutral-950 shadow' : 'text-neutral-400 hover:text-neutral-200'; ?>">Girls Division</a>
            </div>

            <form method="GET" class="flex items-center space-x-2 bg-neutral-900 border border-neutral-800 px-3 py-1.5 rounded-xl gold-glow w-full md:w-80">
                <input type="hidden" name="division" value="<?php echo $active_division; ?>">
                <svg class="w-4 h-4 text-neutral-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                <input type="text" name="search" value="<?php echo htmlspecialchars($search); ?>" placeholder="Search tournaments..." class="w-full bg-transparent border-none text-xs text-neutral-100 focus:outline-none placeholder-neutral-500">
            </form>
        </div>

        <!-- TOURNAMENTS GRID -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <?php if ($tournaments->num_rows > 0): ?>
                <?php while($row = $tournaments->fetch_assoc()): ?>
                    <div class="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 gold-glow flex flex-col justify-between group hover:border-yellow-600/50 transition-all">
                        <div>
                            <div class="flex items-start justify-between mb-3">
                                <div>
                                    <span class="inline-block px-3 py-1 bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 text-[10px] font-bold rounded-full uppercase tracking-wider mb-2">
                                        <?php echo htmlspecialchars($row['division']); ?> • Category: <?php echo htmlspecialchars($row['birth_year']); ?>
                                    </span>
                                    <h3 class="text-lg font-bold text-neutral-100"><?php echo htmlspecialchars($row['name']); ?></h3>
                                </div>
                                <span class="px-2.5 py-1 bg-neutral-800 border border-neutral-700 text-yellow-400 text-[10px] font-semibold rounded-lg uppercase">
                                    <?php echo htmlspecialchars($row['status']); ?>
                                </span>
                            </div>
                            <p class="text-xs text-neutral-400 mb-2">Structure: <strong class="text-yellow-400"><?php echo htmlspecialchars($row['format_type']); ?></strong></p>
                            <p class="text-xs text-neutral-400 mb-6"><?php echo htmlspecialchars($row['description']); ?></p>
                        </div>

                        <div>
                            <!-- PROMINENT VIEW GROUPS & STANDINGS BUTTON -->
                            <div class="mb-4">
                                <a href="tournament_details.php?id=<?php echo $row['id']; ?>" class="w-full py-2.5 px-4 bg-gradient-to-r from-yellow-600 to-yellow-500 hover:from-yellow-500 text-neutral-950 font-bold rounded-xl text-xs uppercase tracking-wider shadow-lg flex items-center justify-center space-x-2 transition-all">
                                    <span>🏆 View Groups & Standings</span>
                                </a>
                            </div>

                            <div class="pt-4 border-t border-neutral-800 flex items-center justify-between text-xs">
                                <span class="text-neutral-400">Teams: <strong class="text-neutral-200"><?php echo $row['current_teams']; ?> / <?php echo $row['max_teams']; ?></strong></span>
                                <div class="flex items-center space-x-2">
                                    <button onclick='openEditModal(<?php echo json_encode($row); ?>)' class="px-2.5 py-1 bg-neutral-800 text-neutral-300 rounded-lg hover:bg-neutral-700">Edit</button>
                                    <a href="tournaments.php?division=<?php echo $active_division; ?>&delete=<?php echo $row['id']; ?>" onclick="return confirm('Delete this tournament category?');" class="px-2.5 py-1 bg-red-950/40 text-red-400 rounded-lg border border-red-500/20 hover:bg-red-950">Delete</a>
                                </div>
                            </div>
                        </div>
                    </div>
                <?php endwhile; ?>
            <?php else: ?>
                <div class="col-span-2 text-center py-12 text-neutral-500 text-xs">No tournaments found for this division. Switch to Girls Division or create a new tournament.</div>
            <?php endif; ?>
        </div>
    </main>

    <!-- ADD / EDIT TOURNAMENT MODAL -->
    <div id="tourneyModal" class="fixed inset-0 bg-neutral-950/80 backdrop-blur-sm hidden items-center justify-center z-50 p-4">
        <div class="bg-neutral-900 border border-yellow-600/30 rounded-2xl w-full max-w-md p-6 gold-glow">
            <div class="flex items-center justify-between mb-4 pb-2 border-b border-neutral-800">
                <h3 id="modalTitle" class="text-lg font-bold text-neutral-100 uppercase">Create Group Tournament</h3>
                <button onclick="closeModal()" class="text-neutral-400 hover:text-white">✕</button>
            </div>
            <form method="POST" class="space-y-4">
                <input type="hidden" name="tournament_id" id="editTourneyId">
                <div>
                    <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Tournament Name</label>
                    <input type="text" name="name" id="editName" required placeholder="e.g. Challenger's Girls Cup" class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white focus:border-yellow-500 focus:outline-none">
                </div>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Division</label>
                        <select name="division" id="editDivision" class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                            <option value="Boys">Boys</option>
                            <option value="Girls">Girls</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Age Generation</label>
                        <select name="birth_year" id="editBirthYear" class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                            <option value="2014">2014</option>
                            <option value="2012">2012</option>
                            <option value="2010">2010</option>
                            <option value="2008">2008</option>
                            <option value="1st Team">1st Team</option>
                        </select>
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Format Structure</label>
                        <select name="format_type" id="editFormat" class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                            <option value="Group Stage & Knockouts">Group Stage & Knockouts</option>
                            <option value="Group A & Group B">Group A & Group B</option>
                            <option value="Single Elimination">Single Elimination</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Max Teams</label>
                        <input type="number" name="max_teams" id="editMaxTeams" value="8" required class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                    </div>
                </div>
                <div id="statusField" style="display:none;">
                    <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Status</label>
                    <select name="status" id="editStatus" class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                        <option value="Active">Active</option>
                        <option value="Upcoming">Upcoming</option>
                        <option value="Finished">Finished</option>
                    </select>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Description / Group Details</label>
                    <textarea name="description" id="editDesc" rows="2" placeholder="e.g. 2 Groups of 4 teams each, top 2 advance to knockouts." class="w-full px-4 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white"></textarea>
                </div>
                <div class="flex justify-end space-x-3 pt-2">
                    <button type="button" onclick="closeModal()" class="px-4 py-2 bg-neutral-800 text-xs font-bold rounded-xl text-neutral-300 uppercase">Cancel</button>
                    <button type="submit" name="add_tournament" id="submitBtn" class="px-4 py-2 bg-yellow-500 hover:bg-yellow-400 text-neutral-950 font-bold text-xs rounded-xl uppercase">Create Tournament</button>
                </div>
            </form>
        </div>
    </div>

    <script>
        function openAddModal() {
            document.getElementById('modalTitle').innerText = "Create Group Tournament";
            document.getElementById('editTourneyId').value = '';
            document.getElementById('editName').value = '';
            document.getElementById('editFormat').value = 'Group Stage & Knockouts';
            document.getElementById('editDesc').value = '';
            document.getElementById('statusField').style.display = 'none';
            document.getElementById('submitBtn').name = 'add_tournament';
            document.getElementById('submitBtn').innerText = 'Create Tournament';
            document.getElementById('tourneyModal').classList.remove('hidden');
            document.getElementById('tourneyModal').classList.add('flex');
        }

        function openEditModal(t) {
            document.getElementById('modalTitle').innerText = "Edit Tournament";
            document.getElementById('editTourneyId').value = t.id;
            document.getElementById('editName').value = t.name;
            document.getElementById('editDivision').value = t.division;
            document.getElementById('editBirthYear').value = t.birth_year;
            document.getElementById('editFormat').value = t.format_type;
            document.getElementById('editMaxTeams').value = t.max_teams;
            document.getElementById('editStatus').value = t.status;
            document.getElementById('editDesc').value = t.description;
            document.getElementById('statusField').style.display = 'block';
            document.getElementById('submitBtn').name = 'edit_tournament';
            document.getElementById('submitBtn').innerText = 'Update Tournament';
            document.getElementById('tourneyModal').classList.remove('hidden');
            document.getElementById('tourneyModal').classList.add('flex');
        }

        function closeModal() {
            document.getElementById('tourneyModal').classList.add('hidden');
            document.getElementById('tourneyModal').classList.remove('flex');
        }
    </script>
</body>
</html>