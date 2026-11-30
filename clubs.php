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

// Ensure the generations column supports multiple values
$conn->query("ALTER TABLE clubs MODIFY COLUMN generations VARCHAR(255) DEFAULT '2014'");

$message = "";

// Your exact generations list
$available_generations = ['1st team', '2008', '2010', '2012', '2014'];

// Handle Adding a New Club (With File Upload)
if ($_SERVER["REQUEST_METHOD"] == "POST" && isset($_POST['add_club'])) {
    $club_name = $conn->real_escape_string($_POST['club_name']);
    $location = $conn->real_escape_string($_POST['location']);
    $gender = $conn->real_escape_string($_POST['gender']);
    
    $selected_gens = isset($_POST['generations']) ? $_POST['generations'] : [];
    $generations = !empty($selected_gens) ? implode(', ', $selected_gens) : '2014';

    $logo_path = '';
    // Handle File Upload
    if (isset($_FILES['logo_file']) && $_FILES['logo_file']['error'] == 0) {
        $target_dir = "uploads/";
        if (!is_dir($target_dir)) {
            mkdir($target_dir, 0777, true);
        }
        $file_extension = pathinfo($_FILES['logo_file']['name'], PATHINFO_EXTENSION);
        $file_name = time() . '_' . preg_replace('/[^a-zA-Z0-9]/', '_', $club_name) . '.' . $file_extension;
        $target_file = $target_dir . $file_name;
        
        if (move_uploaded_file($_FILES['logo_file']['tmp_name'], $target_file)) {
            $logo_path = $target_file;
        }
    }

    if (!empty($club_name)) {
        $check = $conn->query("SELECT * FROM clubs WHERE club_name = '$club_name'");
        if ($check->num_rows > 0) {
            $message = "Error: A club with this name already exists!";
        } else {
            $conn->query("INSERT INTO clubs (club_name, location, gender, logo_url, generations) VALUES ('$club_name', '$location', '$gender', '$logo_path', '$generations')");
            $message = "Club registered successfully with uploaded logo!";
        }
    } else {
        $message = "Club name cannot be empty.";
    }
}

// Handle Editing an Existing Club (Without changing logo)
if ($_SERVER["REQUEST_METHOD"] == "POST" && isset($_POST['edit_club'])) {
    $club_id = intval($_POST['club_id']);
    $club_name = $conn->real_escape_string($_POST['club_name']);
    $location = $conn->real_escape_string($_POST['location']);
    $gender = $conn->real_escape_string($_POST['gender']);
    
    $selected_gens = isset($_POST['generations']) ? $_POST['generations'] : [];
    $generations = !empty($selected_gens) ? implode(', ', $selected_gens) : '2014';

    $conn->query("UPDATE clubs SET club_name = '$club_name', location = '$location', gender = '$gender', generations = '$generations' WHERE id = $club_id");
    $message = "Club updated successfully!";
}

// Handle Deleting a Club
if (isset($_GET['delete_club'])) {
    $club_id = intval($_GET['delete_club']);
    $conn->query("DELETE FROM clubs WHERE id = $club_id");
    header("Location: clubs.php");
    exit();
}

// Fetch all clubs
$clubs_result = $conn->query("SELECT * FROM clubs ORDER BY club_name ASC");
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Manage Clubs - Challenger's</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
        .gold-gradient-text { background: linear-gradient(135deg, #FFF6BD 0%, #D4AF37 50%, #996515 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .gold-glow { box-shadow: 0 0 20px rgba(212, 175, 55, 0.1); }
    </style>
    <script>
        const availableGens = <?php echo json_encode($available_generations); ?>;

        function openAddModal() {
            availableGens.forEach(gen => {
                const cb = document.getElementById('add_gen_' + CSS.escape(gen));
                if (cb) cb.checked = false;
            });
            document.getElementById('addClubModal').classList.remove('hidden');
            document.getElementById('addClubModal').classList.add('flex');
        }
        function closeAddModal() {
            document.getElementById('addClubModal').classList.add('hidden');
            document.getElementById('addClubModal').classList.remove('flex');
        }

        function openEditModal(c) {
            document.getElementById('editClubId').value = c.id;
            document.getElementById('editClubName').value = c.club_name;
            document.getElementById('editLocation').value = c.location;
            document.getElementById('editGender').value = c.gender;

            const clubGens = c.generations ? c.generations.split(',').map(g => g.trim()) : [];
            availableGens.forEach(gen => {
                const cb = document.getElementById('edit_gen_' + CSS.escape(gen));
                if (cb) {
                    cb.checked = clubGens.includes(gen);
                }
            });

            document.getElementById('editClubModal').classList.remove('hidden');
            document.getElementById('editClubModal').classList.add('flex');
        }
        function closeEditModal() {
            document.getElementById('editClubModal').classList.add('hidden');
            document.getElementById('editClubModal').classList.remove('flex');
        }
    </script>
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
            <a href="dashboard.php" class="flex items-center space-x-3 px-4 py-3 rounded-xl text-neutral-400 hover:bg-neutral-800 text-xs">Back to Main</a>
        </div>
    </aside>

    <!-- MAIN CONTENT -->
    <main class="flex-1 flex flex-col p-8 space-y-8 overflow-y-auto">
        
        <!-- Header Banner -->
        <div class="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 gold-glow flex flex-wrap items-center justify-between gap-4">
            <div>
                <span class="inline-block px-3 py-1 bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 text-[10px] font-bold rounded-full uppercase tracking-wider mb-2">Global Directory</span>
                <h1 class="text-2xl font-extrabold text-neutral-100">Registered Clubs & Teams</h1>
            </div>
            <button onclick="openAddModal()" class="px-4 py-2 bg-gradient-to-r from-yellow-600 to-yellow-500 text-neutral-950 font-bold rounded-xl text-xs uppercase tracking-wider shadow-lg">+ Register New Club</button>
        </div>

        <?php if (!empty($message)): ?>
            <div class="p-4 bg-green-950/50 border border-green-500/50 text-green-300 rounded-xl text-xs"><?php echo $message; ?></div>
        <?php endif; ?>

        <!-- CLUBS TABLE -->
        <div class="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden gold-glow mb-12">
            <div class="p-6 border-b border-neutral-800 flex items-center justify-between">
                <h3 class="text-sm font-bold uppercase tracking-wider text-neutral-200">🛡️ All Clubs & Assigned Generations</h3>
                <span class="text-xs text-neutral-400">Total Clubs: <?php echo $clubs_result->num_rows; ?></span>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse">
                    <thead>
                        <tr class="bg-neutral-950 text-neutral-400 text-[10px] uppercase tracking-wider border-b border-neutral-800">
                            <th class="p-4">Club Logo & Name</th>
                            <th class="p-4">Location</th>
                            <th class="p-4">Division</th>
                            <th class="p-4">Generations Allowed</th>
                            <th class="p-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-neutral-800 text-xs">
                        <?php if ($clubs_result->num_rows > 0): ?>
                            <?php while($club = $clubs_result->fetch_assoc()): 
                                $logo = (!empty($club['logo_url']) && file_exists($club['logo_url'])) ? $club['logo_url'] : 'https://via.placeholder.com/40';
                            ?>
                                <tr class="hover:bg-neutral-800/40">
                                    <td class="p-4 flex items-center space-x-3">
                                        <div class="w-10 h-10 rounded-xl bg-neutral-950 border border-yellow-500/30 overflow-hidden flex-shrink-0">
                                            <img src="<?php echo htmlspecialchars($logo); ?>" class="w-full h-full object-cover">
                                        </div>
                                        <span class="font-bold text-neutral-100"><?php echo htmlspecialchars($club['club_name']); ?></span>
                                    </td>
                                    <td class="p-4 text-neutral-300">📍 <?php echo htmlspecialchars($club['location']); ?></td>
                                    <td class="p-4">
                                        <span class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-neutral-800 text-yellow-400 border border-yellow-500/20">
                                            <?php echo htmlspecialchars($club['gender']); ?>
                                        </span>
                                    </td>
                                    <td class="p-4">
                                        <div class="flex flex-wrap gap-1">
                                            <?php 
                                            $gens = explode(',', $club['generations']);
                                            foreach($gens as $gen) {
                                                echo '<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-yellow-500/10 text-yellow-400 border border-yellow-500/30">' . trim($gen) . '</span>';
                                            }
                                            ?>
                                        </div>
                                    </td>
                                    <td class="p-4 text-right space-x-2">
                                        <a href="view_club.php?id=<?php echo $club['id']; ?>" class="px-3 py-1 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 font-semibold rounded-lg inline-block">View</a>
                                        <button onclick='openEditModal(<?php echo json_encode($club, JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_HEX_AMP); ?>)' class="px-3 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-semibold rounded-lg">Edit</button>
                                        <a href="clubs.php?delete_club=<?php echo $club['id']; ?>" onclick="return confirm('Delete this club?');" class="px-3 py-1 bg-red-950/40 hover:bg-red-950 text-red-400 border border-red-500/20 font-semibold rounded-lg">Delete</a>
                                    </td>
                                </tr>
                            <?php endwhile; ?>
                        <?php else: ?>
                            <tr><td colspan="5" class="p-8 text-center text-neutral-500">No clubs registered yet. Click register to add your first club.</td></tr>
                        <?php endif; ?>
                    </tbody>
                </table>
            </div>
        </div>

    </main>

    <!-- ADD CLUB MODAL -->
    <div id="addClubModal" class="fixed inset-0 bg-neutral-950/80 backdrop-blur-sm hidden items-center justify-center z-50 p-4 overflow-y-auto">
        <div class="bg-neutral-900 border border-yellow-600/30 rounded-2xl w-full max-w-md p-6 gold-glow space-y-4 my-auto">
            <div class="flex items-center justify-between pb-2 border-b border-neutral-800">
                <h3 class="text-lg font-bold text-neutral-100 uppercase">Register New Club</h3>
                <button onclick="closeAddModal()" class="text-neutral-400 hover:text-white">✕</button>
            </div>
            <form method="POST" enctype="multipart/form-data" class="space-y-4">
                <div>
                    <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Club Name</label>
                    <input type="text" name="club_name" required placeholder="e.g. Zamalek SC, Al Ahly" class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Location / Home Ground</label>
                    <input type="text" name="location" required placeholder="e.g. Cairo Stadium Arena" class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Division / Gender</label>
                    <select name="gender" required class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                        <option value="Boys">Boys</option>
                        <option value="Girls">Girls</option>
                        <option value="Boys & Girls">Boys & Girls</option>
                    </select>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-neutral-400 uppercase mb-2">Allowed Generations (Select All That Apply)</label>
                    <div class="grid grid-cols-2 gap-2 bg-neutral-950 p-3 rounded-xl border border-neutral-800">
                        <?php foreach($available_generations as $gen): ?>
                            <label class="flex items-center space-x-2 text-xs text-neutral-300 cursor-pointer">
                                <input type="checkbox" name="generations[]" value="<?php echo htmlspecialchars($gen); ?>" id="add_gen_<?php echo htmlspecialchars($gen); ?>" class="rounded bg-neutral-900 border-neutral-700 text-yellow-500 focus:ring-0">
                                <span class="font-semibold text-yellow-400"><?php echo htmlspecialchars($gen); ?></span>
                            </label>
                        <?php endforeach; ?>
                    </div>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Upload Club Logo</label>
                    <input type="file" name="logo_file" accept="image/*" class="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-neutral-300 file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-yellow-500 file:text-neutral-950 hover:file:bg-yellow-400">
                </div>
                <div class="flex justify-end space-x-3 pt-2">
                    <button type="button" onclick="closeAddModal()" class="px-4 py-2 bg-neutral-800 text-xs font-bold rounded-xl text-neutral-300 uppercase">Cancel</button>
                    <button type="submit" name="add_club" class="px-4 py-2 bg-yellow-500 hover:bg-yellow-400 text-neutral-950 font-bold text-xs rounded-xl uppercase">Save Club</button>
                </div>
            </form>
        </div>
    </div>

    <!-- EDIT CLUB MODAL -->
    <div id="editClubModal" class="fixed inset-0 bg-neutral-950/80 backdrop-blur-sm hidden items-center justify-center z-50 p-4 overflow-y-auto">
        <div class="bg-neutral-900 border border-yellow-600/30 rounded-2xl w-full max-w-md p-6 gold-glow space-y-4 my-auto">
            <div class="flex items-center justify-between pb-2 border-b border-neutral-800">
                <h3 class="text-lg font-bold text-neutral-100 uppercase">Edit Club Details</h3>
                <button onclick="closeEditModal()" class="text-neutral-400 hover:text-white">✕</button>
            </div>
            <form method="POST" class="space-y-4">
                <input type="hidden" name="club_id" id="editClubId">
                <div>
                    <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Club Name</label>
                    <input type="text" name="club_name" id="editClubName" required class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Location / Home Ground</label>
                    <input type="text" name="location" id="editLocation" required class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-neutral-400 uppercase mb-1">Division / Gender</label>
                    <select name="gender" id="editGender" required class="w-full px-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white">
                        <option value="Boys">Boys</option>
                        <option value="Girls">Girls</option>
                        <option value="Boys & Girls">Boys & Girls</option>
                    </select>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-neutral-400 uppercase mb-2">Allowed Generations (Select All That Apply)</label>
                    <div class="grid grid-cols-2 gap-2 bg-neutral-950 p-3 rounded-xl border border-neutral-800">
                        <?php foreach($available_generations as $gen): ?>
                            <label class="flex items-center space-x-2 text-xs text-neutral-300 cursor-pointer">
                                <input type="checkbox" name="generations[]" value="<?php echo htmlspecialchars($gen); ?>" id="edit_gen_<?php echo htmlspecialchars($gen); ?>" class="rounded bg-neutral-900 border-neutral-700 text-yellow-500 focus:ring-0">
                                <span class="font-semibold text-yellow-400"><?php echo htmlspecialchars($gen); ?></span>
                            </label>
                        <?php endforeach; ?>
                    </div>
                </div>
                <div class="flex justify-end space-x-3 pt-2">
                    <button type="button" onclick="closeEditModal()" class="px-4 py-2 bg-neutral-800 text-xs font-bold rounded-xl text-neutral-300 uppercase">Cancel</button>
                    <button type="submit" name="edit_club" class="px-4 py-2 bg-yellow-500 hover:bg-yellow-400 text-neutral-950 font-bold text-xs rounded-xl uppercase">Update Club</button>
                </div>
            </form>
        </div>
    </div>

</body>
</html>