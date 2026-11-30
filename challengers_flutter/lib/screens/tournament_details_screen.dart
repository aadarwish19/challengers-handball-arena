import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../models/models.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/challengers_widgets.dart';

class TournamentDetailsScreen extends StatefulWidget {
  final AppState appState;
  final int tournamentId;

  const TournamentDetailsScreen({
    super.key,
    required this.appState,
    required this.tournamentId,
  });

  @override
  State<TournamentDetailsScreen> createState() =>
      _TournamentDetailsScreenState();
}

class _TournamentDetailsScreenState extends State<TournamentDetailsScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabCtrl;
  late Future<TournamentDetailsData> _detailsFuture;

  @override
  void initState() {
    super.initState();
    _tabCtrl = TabController(length: 2, vsync: this);
    _reload();
  }

  @override
  void dispose() {
    _tabCtrl.dispose();
    super.dispose();
  }

  void _reload() {
    _detailsFuture =
        widget.appState.repository.getTournamentDetails(widget.tournamentId);
  }

  void _showSnack(String msg, {bool isError = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(msg),
        backgroundColor:
            isError ? const Color(0xFF450A0A) : const Color(0xFF052E16),
      ),
    );
  }

  Future<void> _openCreateRoundDialog() async {
    final nameCtrl = TextEditingController();
    final countCtrl = TextEditingController(text: '4');

    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text(
          'CREATE ROUND & GROUPS',
          style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
        ),
        content: SizedBox(
          width: 380,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(
                controller: nameCtrl,
                decoration: const InputDecoration(
                  labelText: 'ROUND NAME',
                  hintText: 'e.g. Primary Round, Round of 32',
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: countCtrl,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(
                  labelText: 'NUMBER OF GROUPS',
                ),
              ),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('CANCEL'),
          ),
          ElevatedButton(
            onPressed: () async {
              final count = int.tryParse(countCtrl.text.trim()) ?? 0;
              if (nameCtrl.text.trim().isEmpty || count <= 0) {
                _showSnack(
                  'Please enter a valid round name and group count.',
                  isError: true,
                );
                return;
              }
              try {
                await widget.appState.repository.createRoundWithGroups(
                  tournamentId: widget.tournamentId,
                  roundName: nameCtrl.text.trim(),
                  groupCount: count,
                );
                if (ctx.mounted) Navigator.pop(ctx);
                _showSnack('Round created with $count groups!');
                setState(_reload);
              } catch (e) {
                _showSnack(e.toString(), isError: true);
              }
            },
            child: const Text('CREATE GROUPS'),
          ),
        ],
      ),
    );
  }

  Future<void> _openEditRoundDialog(TournamentRound round) async {
    final ctrl = TextEditingController(text: round.roundName);
    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('EDIT ROUND NAME'),
        content: TextField(
          controller: ctrl,
          decoration: const InputDecoration(labelText: 'ROUND NAME'),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('CANCEL'),
          ),
          ElevatedButton(
            onPressed: () async {
              if (ctrl.text.trim().isEmpty) return;
              try {
                await widget.appState.repository.editRound(
                  roundId: round.id,
                  roundName: ctrl.text.trim(),
                );
                if (ctx.mounted) Navigator.pop(ctx);
                _showSnack('Round updated!');
                setState(_reload);
              } catch (e) {
                _showSnack(e.toString(), isError: true);
              }
            },
            child: const Text('UPDATE ROUND'),
          ),
        ],
      ),
    );
  }

  Future<void> _openEditGroupDialog(TournamentGroup group) async {
    final ctrl = TextEditingController(text: group.groupName);
    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('EDIT GROUP NAME'),
        content: TextField(
          controller: ctrl,
          decoration: const InputDecoration(labelText: 'GROUP NAME'),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('CANCEL'),
          ),
          ElevatedButton(
            onPressed: () async {
              if (ctrl.text.trim().isEmpty) return;
              try {
                await widget.appState.repository.editGroup(
                  groupId: group.id,
                  groupName: ctrl.text.trim(),
                );
                if (ctx.mounted) Navigator.pop(ctx);
                _showSnack('Group updated!');
                setState(_reload);
              } catch (e) {
                _showSnack(e.toString(), isError: true);
              }
            },
            child: const Text('UPDATE GROUP'),
          ),
        ],
      ),
    );
  }

  Future<void> _openAddTeamDialog(
    TournamentRound round,
    TournamentGroup group,
    List<Club> availableClubs,
  ) async {
    String? selectedClub =
        availableClubs.isNotEmpty ? availableClubs.first.clubName : null;

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: Text(
            'ADD TEAM TO ${round.roundName.toUpperCase()} - ${group.groupName.toUpperCase()}',
            style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
          ),
          content: SizedBox(
            width: 380,
            child: availableClubs.isEmpty
                ? const Text(
                    'No registered clubs match this tournament division and age category.',
                    style: TextStyle(color: AppColors.textSecondary),
                  )
                : DropdownButtonFormField<String>(
                    value: selectedClub,
                    isExpanded: true,
                    decoration:
                        const InputDecoration(labelText: 'SELECT CLUB / TEAM'),
                    items: availableClubs
                        .map(
                          (c) => DropdownMenuItem(
                            value: c.clubName,
                            child: Text(
                              '${c.clubName} (${c.generations})',
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                        )
                        .toList(),
                    onChanged: (v) => setDialogState(() => selectedClub = v),
                  ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('CANCEL'),
            ),
            if (availableClubs.isNotEmpty)
              ElevatedButton(
                onPressed: () async {
                  if (selectedClub == null) return;
                  try {
                    await widget.appState.repository.addTeamToGroup(
                      tournamentId: widget.tournamentId,
                      groupId: group.id,
                      teamName: selectedClub!,
                    );
                    if (ctx.mounted) Navigator.pop(ctx);
                    _showSnack('Team added to group!');
                    setState(_reload);
                  } catch (e) {
                    _showSnack(e.toString(), isError: true);
                  }
                },
                child: const Text('ADD TEAM'),
              ),
          ],
        ),
      ),
    );
  }

  Future<void> _openViewGroupDialog(
    TournamentRound round,
    TournamentGroup group,
  ) async {
    final repo = widget.appState.repository;
    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(
          '${round.roundName.toUpperCase()} - ${group.groupName.toUpperCase()}',
          style: const TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w900,
            color: AppColors.goldBright,
          ),
        ),
        content: SizedBox(
          width: 680,
          child: SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: _StandingsTable(
              teams: group.teams,
              resolveUrl: repo.resolveImageUrl,
              compact: false,
            ),
          ),
        ),
        actions: [
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('CLOSE'),
          ),
        ],
      ),
    );
  }

  Future<void> _openScheduleMatchDialog(List<TournamentRound> rounds) async {
    final allGroups = <(TournamentRound, TournamentGroup)>[
      for (final r in rounds)
        for (final g in r.groups) (r, g),
    ];

    if (allGroups.isEmpty) {
      _showSnack('Create a round and add teams to groups first.', isError: true);
      return;
    }

    TournamentGroup selectedGroup = allGroups.first.$2;
    TournamentRound selectedRound = allGroups.first.$1;
    String? homeTeam =
        selectedGroup.teams.isNotEmpty ? selectedGroup.teams.first.teamName : null;
    String? awayTeam = selectedGroup.teams.length > 1
        ? selectedGroup.teams[1].teamName
        : homeTeam;
    final stageCtrl = TextEditingController(
      text: '${selectedRound.roundName} - ${selectedGroup.groupName} (Leg 1)',
    );
    final locationCtrl = TextEditingController(
      text: selectedGroup.teams.isNotEmpty
          ? selectedGroup.teams.first.location
          : 'Home Ground',
    );
    DateTime selectedDateTime = DateTime.now().add(const Duration(days: 1));

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: const Text(
            'SCHEDULE TOURNAMENT MATCH',
            style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
          ),
          content: SizedBox(
            width: 440,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  DropdownButtonFormField<int>(
                    value: selectedGroup.id,
                    isExpanded: true,
                    decoration: const InputDecoration(labelText: 'SELECT GROUP'),
                    items: allGroups
                        .map(
                          (pair) => DropdownMenuItem(
                            value: pair.$2.id,
                            child: Text(
                              '${pair.$1.roundName} - ${pair.$2.groupName}',
                            ),
                          ),
                        )
                        .toList(),
                    onChanged: (gid) {
                      final match =
                          allGroups.firstWhere((pair) => pair.$2.id == gid);
                      setDialogState(() {
                        selectedRound = match.$1;
                        selectedGroup = match.$2;
                        homeTeam = selectedGroup.teams.isNotEmpty
                            ? selectedGroup.teams.first.teamName
                            : null;
                        awayTeam = selectedGroup.teams.length > 1
                            ? selectedGroup.teams[1].teamName
                            : homeTeam;
                        stageCtrl.text =
                            '${selectedRound.roundName} - ${selectedGroup.groupName} (Leg 1)';
                        locationCtrl.text = selectedGroup.teams.isNotEmpty
                            ? selectedGroup.teams.first.location
                            : 'Home Ground';
                      });
                    },
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: stageCtrl,
                    decoration: const InputDecoration(labelText: 'STAGE LABEL'),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          value: homeTeam,
                          isExpanded: true,
                          decoration:
                              const InputDecoration(labelText: 'HOME TEAM'),
                          items: selectedGroup.teams
                              .map(
                                (t) => DropdownMenuItem(
                                  value: t.teamName,
                                  child: Text(
                                    t.teamName,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ),
                              )
                              .toList(),
                          onChanged: (v) {
                            final matches = selectedGroup.teams
                                .where((el) => el.teamName == v);
                            final t = matches.isEmpty ? null : matches.first;
                            setDialogState(() {
                              homeTeam = v;
                              locationCtrl.text = t?.location ?? 'Home Ground';
                            });
                          },
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          value: awayTeam,
                          isExpanded: true,
                          decoration:
                              const InputDecoration(labelText: 'AWAY TEAM'),
                          items: selectedGroup.teams
                              .map(
                                (t) => DropdownMenuItem(
                                  value: t.teamName,
                                  child: Text(
                                    t.teamName,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ),
                              )
                              .toList(),
                          onChanged: (v) => setDialogState(() => awayTeam = v),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: locationCtrl,
                    decoration: const InputDecoration(
                      labelText: 'MATCH LOCATION (AUTO-SET)',
                    ),
                  ),
                  const SizedBox(height: 12),
                  ListTile(
                    contentPadding: const EdgeInsets.symmetric(horizontal: 12),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                      side: const BorderSide(color: AppColors.border),
                    ),
                    tileColor: AppColors.bgDark,
                    title: const Text(
                      'DATE & TIME',
                      style: TextStyle(
                        fontSize: 11,
                        color: AppColors.textSecondary,
                      ),
                    ),
                    subtitle: Text(
                      DateFormat('MMM d, yyyy - HH:mm')
                          .format(selectedDateTime),
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    trailing: const Icon(
                      Icons.calendar_today,
                      color: AppColors.gold,
                      size: 18,
                    ),
                    onTap: () async {
                      final date = await showDatePicker(
                        context: ctx,
                        initialDate: selectedDateTime,
                        firstDate: DateTime(2020),
                        lastDate: DateTime(2035),
                      );
                      if (date == null || !ctx.mounted) return;
                      final time = await showTimePicker(
                        context: ctx,
                        initialTime: TimeOfDay.fromDateTime(selectedDateTime),
                      );
                      if (time == null) return;
                      setDialogState(() {
                        selectedDateTime = DateTime(
                          date.year,
                          date.month,
                          date.day,
                          time.hour,
                          time.minute,
                        );
                      });
                    },
                  ),
                ],
              ),
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('CANCEL'),
            ),
            ElevatedButton(
              onPressed: () async {
                if (homeTeam == null || awayTeam == null || homeTeam == awayTeam) {
                  _showSnack(
                    'Select two different teams from the group.',
                    isError: true,
                  );
                  return;
                }
                try {
                  await widget.appState.repository.addMatch(
                    tournamentId: widget.tournamentId,
                    homeTeam: homeTeam!,
                    awayTeam: awayTeam!,
                    matchDate: DateFormat('yyyy-MM-dd HH:mm:ss')
                        .format(selectedDateTime),
                    stage: stageCtrl.text.trim(),
                    location: locationCtrl.text.trim(),
                  );
                  if (ctx.mounted) Navigator.pop(ctx);
                  _showSnack('Match fixture scheduled!');
                  _tabCtrl.animateTo(1);
                  setState(_reload);
                } catch (e) {
                  _showSnack(e.toString(), isError: true);
                }
              },
              child: const Text('SAVE FIXTURE'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _openEditMatchDialog(MatchFixture match) async {
    final stageCtrl = TextEditingController(text: match.stage);
    final homeCtrl = TextEditingController(text: match.homeTeam);
    final awayCtrl = TextEditingController(text: match.awayTeam);
    final locCtrl = TextEditingController(text: match.location);
    final dateCtrl = TextEditingController(text: match.matchDate);

    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('EDIT MATCH FIXTURE'),
        content: SizedBox(
          width: 420,
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(
                  controller: stageCtrl,
                  decoration: const InputDecoration(labelText: 'STAGE / ROUND'),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: homeCtrl,
                        decoration:
                            const InputDecoration(labelText: 'HOME TEAM'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: TextField(
                        controller: awayCtrl,
                        decoration:
                            const InputDecoration(labelText: 'AWAY TEAM'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: locCtrl,
                  decoration: const InputDecoration(labelText: 'LOCATION'),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: dateCtrl,
                  decoration: const InputDecoration(
                    labelText: 'DATE & TIME (YYYY-MM-DD HH:MM:SS)',
                  ),
                ),
              ],
            ),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('CANCEL'),
          ),
          ElevatedButton(
            onPressed: () async {
              try {
                await widget.appState.repository.editMatch(
                  matchId: match.id,
                  homeTeam: homeCtrl.text.trim(),
                  awayTeam: awayCtrl.text.trim(),
                  matchDate: dateCtrl.text.trim(),
                  stage: stageCtrl.text.trim(),
                  location: locCtrl.text.trim(),
                );
                if (ctx.mounted) Navigator.pop(ctx);
                _showSnack('Match fixture updated!');
                setState(_reload);
              } catch (e) {
                _showSnack(e.toString(), isError: true);
              }
            },
            child: const Text('UPDATE FIXTURE'),
          ),
        ],
      ),
    );
  }

  Future<void> _openScoreDialog(MatchFixture match) async {
    final homeCtrl = TextEditingController(text: '${match.homeScore}');
    final awayCtrl = TextEditingController(text: '${match.awayScore}');
    String status = match.matchStatus;
    if (!['Scheduled', 'Live', 'Finished'].contains(status)) {
      status = 'Scheduled';
    }

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: Text(
            '${match.homeTeam} vs ${match.awayTeam}',
            style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
          ),
          content: SizedBox(
            width: 380,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (match.stage.isNotEmpty) ...[
                  Text(
                    match.stage,
                    style: const TextStyle(
                      fontSize: 12,
                      color: AppColors.goldBright,
                    ),
                  ),
                  const SizedBox(height: 12),
                ],
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: homeCtrl,
                        keyboardType: TextInputType.number,
                        decoration: InputDecoration(
                          labelText: '${match.homeTeam} Score',
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: TextField(
                        controller: awayCtrl,
                        keyboardType: TextInputType.number,
                        decoration: InputDecoration(
                          labelText: '${match.awayTeam} Score',
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  value: status,
                  decoration: const InputDecoration(labelText: 'STATUS'),
                  items: const [
                    DropdownMenuItem(
                      value: 'Scheduled',
                      child: Text('Scheduled'),
                    ),
                    DropdownMenuItem(value: 'Live', child: Text('Live 🔴')),
                    DropdownMenuItem(
                      value: 'Finished',
                      child: Text('Finished ✅'),
                    ),
                  ],
                  onChanged: (v) =>
                      setDialogState(() => status = v ?? 'Scheduled'),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('CANCEL'),
            ),
            ElevatedButton(
              onPressed: () async {
                final homeScore = int.tryParse(homeCtrl.text.trim()) ?? 0;
                final awayScore = int.tryParse(awayCtrl.text.trim()) ?? 0;
                try {
                  await widget.appState.repository.updateMatchScore(
                    matchId: match.id,
                    homeScore: homeScore,
                    awayScore: awayScore,
                    matchStatus: status,
                  );
                  if (ctx.mounted) Navigator.pop(ctx);
                  _showSnack('Match score & standings updated!');
                  setState(_reload);
                } catch (e) {
                  _showSnack(e.toString(), isError: true);
                }
              },
              child: const Text('UPDATE SCORE & STANDINGS'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final repo = widget.appState.repository;

    return FutureBuilder<TournamentDetailsData>(
      future: _detailsFuture,
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return Scaffold(
            appBar: AppBar(title: const Text('Tournament Details')),
            body: const Center(
              child: CircularProgressIndicator(color: AppColors.gold),
            ),
          );
        }
        if (snapshot.hasError) {
          return Scaffold(
            appBar: AppBar(title: const Text('Tournament Details')),
            body: Center(
              child: Text(
                'Error loading tournament: ${snapshot.error}',
                style: const TextStyle(color: AppColors.danger),
              ),
            ),
          );
        }

        final data = snapshot.data!;
        final t = data.tournament;

        return Scaffold(
          appBar: AppBar(
            title: Text(
              t.name,
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900),
            ),
            actions: [
              TextButton.icon(
                onPressed: () async {
                  try {
                    await repo.resyncStandings(widget.tournamentId);
                    _showSnack('Standings recalculated from finished matches!');
                    setState(_reload);
                  } catch (e) {
                    _showSnack(e.toString(), isError: true);
                  }
                },
                icon: const Icon(Icons.sync, color: AppColors.gold, size: 18),
                label: const Text(
                  'RESYNC',
                  style: TextStyle(color: AppColors.gold, fontSize: 12),
                ),
              ),
            ],
            bottom: TabBar(
              controller: _tabCtrl,
              indicatorColor: AppColors.gold,
              labelColor: AppColors.goldBright,
              unselectedLabelColor: AppColors.textSecondary,
              tabs: const [
                Tab(text: '🏆 ROUNDS & STANDINGS'),
                Tab(text: '⚽ ALL MATCHES'),
              ],
            ),
          ),
          body: Column(
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 16, 20, 8),
                child: GoldGlowCard(
                  padding: const EdgeInsets.all(16),
                  child: Wrap(
                    alignment: WrapAlignment.spaceBetween,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    spacing: 12,
                    runSpacing: 12,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '${t.division.toUpperCase()} DIVISION • CATEGORY: ${t.birthYear.toUpperCase()}',
                            style: const TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.w800,
                              color: AppColors.goldBright,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            t.name,
                            style: const TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.w900,
                            ),
                          ),
                        ],
                      ),
                      Wrap(
                        spacing: 10,
                        runSpacing: 8,
                        children: [
                          OutlinedButton.icon(
                            onPressed: _openCreateRoundDialog,
                            icon: const Icon(Icons.add, size: 16),
                            label: const Text('CREATE ROUND & GROUPS'),
                          ),
                          ElevatedButton.icon(
                            onPressed: () =>
                                _openScheduleMatchDialog(data.rounds),
                            icon: const Icon(Icons.event, size: 16),
                            label: const Text('SCHEDULE MATCH'),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
              Expanded(
                child: TabBarView(
                  controller: _tabCtrl,
                  children: [
                    _buildRoundsTab(data, repo.resolveImageUrl),
                    _buildMatchesTab(data.matches, repo.resolveImageUrl),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildRoundsTab(
    TournamentDetailsData data,
    String Function(String) resolveUrl,
  ) {
    if (data.rounds.isEmpty) {
      return Center(
        child: GoldGlowCard(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text(
                'No rounds or groups created yet for this tournament.',
                style: TextStyle(color: AppColors.textMuted),
              ),
              const SizedBox(height: 14),
              ElevatedButton(
                onPressed: _openCreateRoundDialog,
                child: const Text('+ CREATE FIRST ROUND'),
              ),
            ],
          ),
        ),
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.all(20),
      itemCount: data.rounds.length,
      separatorBuilder: (_, __) => const SizedBox(height: 20),
      itemBuilder: (context, index) {
        final rnd = data.rounds[index];
        return GoldGlowCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Wrap(
                alignment: WrapAlignment.spaceBetween,
                crossAxisAlignment: WrapCrossAlignment.center,
                spacing: 12,
                runSpacing: 10,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        rnd.roundName.toUpperCase(),
                        style: const TextStyle(
                          fontSize: 17,
                          fontWeight: FontWeight.w900,
                          color: AppColors.goldBright,
                        ),
                      ),
                      Text(
                        'Contains ${rnd.groups.length} Groups',
                        style: const TextStyle(
                          fontSize: 11,
                          color: AppColors.textSecondary,
                        ),
                      ),
                    ],
                  ),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      ElevatedButton(
                        onPressed: () async {
                          try {
                            final created = await widget.appState.repository
                                .generateRoundFixtures(
                              tournamentId: widget.tournamentId,
                              roundId: rnd.id,
                            );
                            _showSnack('Generated $created fixtures!');
                            _tabCtrl.animateTo(1);
                            setState(_reload);
                          } catch (e) {
                            _showSnack(e.toString(), isError: true);
                          }
                        },
                        child: const Text('⚡ GENERATE FIXTURES'),
                      ),
                      OutlinedButton(
                        onPressed: () => _openEditRoundDialog(rnd),
                        child: const Text('EDIT ROUND'),
                      ),
                      OutlinedButton(
                        style: OutlinedButton.styleFrom(
                          foregroundColor: AppColors.danger,
                        ),
                        onPressed: () async {
                          try {
                            await widget.appState.repository
                                .deleteRound(rnd.id);
                            _showSnack('Round deleted.');
                            setState(_reload);
                          } catch (e) {
                            _showSnack(e.toString(), isError: true);
                          }
                        },
                        child: const Text('DELETE ROUND'),
                      ),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 14),
              const Divider(color: AppColors.border),
              const SizedBox(height: 14),
              LayoutBuilder(
                builder: (context, constraints) {
                  final cols = constraints.maxWidth >= 980
                      ? 2
                      : 1;
                  final width = cols == 2
                      ? (constraints.maxWidth - 16) / 2
                      : constraints.maxWidth;

                  return Wrap(
                    spacing: 16,
                    runSpacing: 16,
                    children: rnd.groups.map((grp) {
                      return SizedBox(
                        width: width,
                        child: Container(
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: AppColors.bgDark,
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(color: AppColors.border),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Row(
                                    children: [
                                      Text(
                                        grp.groupName,
                                        style: const TextStyle(
                                          fontWeight: FontWeight.w800,
                                          fontSize: 14,
                                        ),
                                      ),
                                      IconButton(
                                        icon: const Icon(
                                          Icons.edit,
                                          size: 15,
                                          color: AppColors.textSecondary,
                                        ),
                                        onPressed: () =>
                                            _openEditGroupDialog(grp),
                                      ),
                                    ],
                                  ),
                                  Wrap(
                                    spacing: 4,
                                    children: [
                                      TextButton(
                                        onPressed: () =>
                                            _openViewGroupDialog(rnd, grp),
                                        child: const Text('VIEW'),
                                      ),
                                      TextButton(
                                        onPressed: () => _openAddTeamDialog(
                                          rnd,
                                          grp,
                                          data.availableClubs,
                                        ),
                                        child: const Text('+ TEAM'),
                                      ),
                                      IconButton(
                                        icon: const Icon(
                                          Icons.close,
                                          size: 16,
                                          color: AppColors.danger,
                                        ),
                                        onPressed: () async {
                                          await widget.appState.repository
                                              .deleteGroup(grp.id);
                                          setState(_reload);
                                        },
                                      ),
                                    ],
                                  ),
                                ],
                              ),
                              const Divider(color: AppColors.border),
                              if (grp.teams.isEmpty)
                                const Padding(
                                  padding: EdgeInsets.symmetric(vertical: 12),
                                  child: Center(
                                    child: Text(
                                      'No teams assigned yet.',
                                      style: TextStyle(
                                        fontSize: 11,
                                        color: AppColors.textMuted,
                                      ),
                                    ),
                                  ),
                                )
                              else
                                SingleChildScrollView(
                                  scrollDirection: Axis.horizontal,
                                  child: _StandingsTable(
                                    teams: grp.teams,
                                    resolveUrl: resolveUrl,
                                    compact: true,
                                  ),
                                ),
                            ],
                          ),
                        ),
                      );
                    }).toList(),
                  );
                },
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildMatchesTab(
    List<MatchFixture> matches,
    String Function(String) resolveUrl,
  ) {
    if (matches.isEmpty) {
      return const Center(
        child: Text(
          'No match fixtures scheduled yet.',
          style: TextStyle(color: AppColors.textMuted),
        ),
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.all(20),
      itemCount: matches.length,
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (context, index) {
        final m = matches[index];
        final dt = DateTime.tryParse(m.matchDate);
        final dateStr =
            dt != null ? DateFormat('MMM d, yyyy - HH:mm').format(dt) : m.matchDate;

        return GoldGlowCard(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Wrap(
                alignment: WrapAlignment.spaceBetween,
                crossAxisAlignment: WrapCrossAlignment.center,
                spacing: 8,
                runSpacing: 6,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      if (m.stage.isNotEmpty)
                        Text(
                          m.stage,
                          style: const TextStyle(
                            color: AppColors.goldBright,
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      Text(
                        '$dateStr • ${m.location}',
                        style: const TextStyle(
                          color: AppColors.textSecondary,
                          fontSize: 11,
                        ),
                      ),
                    ],
                  ),
                  StatusBadge(status: m.matchStatus),
                ],
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  Expanded(
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.end,
                      children: [
                        Flexible(
                          child: Text(
                            m.homeTeam,
                            textAlign: TextAlign.right,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontWeight: FontWeight.w800),
                          ),
                        ),
                        const SizedBox(width: 8),
                        ClubLogoAvatar(
                          clubName: m.homeTeam,
                          resolvedLogoUrl: resolveUrl(m.homeLogo),
                          size: 30,
                        ),
                      ],
                    ),
                  ),
                  Container(
                    margin: const EdgeInsets.symmetric(horizontal: 14),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 6,
                    ),
                    decoration: BoxDecoration(
                      color: AppColors.bgDark,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                        color: AppColors.gold.withOpacity(0.35),
                      ),
                    ),
                    child: Text(
                      m.matchStatus == 'Scheduled'
                          ? 'vs'
                          : '${m.homeScore} - ${m.awayScore}',
                      style: const TextStyle(
                        fontWeight: FontWeight.w900,
                        fontSize: 15,
                        color: AppColors.goldBright,
                      ),
                    ),
                  ),
                  Expanded(
                    child: Row(
                      children: [
                        ClubLogoAvatar(
                          clubName: m.awayTeam,
                          resolvedLogoUrl: resolveUrl(m.awayLogo),
                          size: 30,
                        ),
                        const SizedBox(width: 8),
                        Flexible(
                          child: Text(
                            m.awayTeam,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontWeight: FontWeight.w800),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              const Divider(color: AppColors.border),
              Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  TextButton(
                    onPressed: () => _openScoreDialog(m),
                    child: const Text(
                      'SCORE',
                      style: TextStyle(color: AppColors.gold),
                    ),
                  ),
                  TextButton(
                    onPressed: () => _openEditMatchDialog(m),
                    child: const Text('EDIT'),
                  ),
                  TextButton(
                    onPressed: () async {
                      await widget.appState.repository.deleteMatch(m.id);
                      _showSnack('Match deleted.');
                      setState(_reload);
                    },
                    style:
                        TextButton.styleFrom(foregroundColor: AppColors.danger),
                    child: const Text('DELETE'),
                  ),
                ],
              ),
            ],
          ),
        );
      },
    );
  }
}

class _StandingsTable extends StatelessWidget {
  final List<StandingRow> teams;
  final String Function(String) resolveUrl;
  final bool compact;

  const _StandingsTable({
    required this.teams,
    required this.resolveUrl,
    required this.compact,
  });

  @override
  Widget build(BuildContext context) {
    return DataTable(
      columnSpacing: compact ? 12 : 18,
      horizontalMargin: compact ? 8 : 14,
      headingRowHeight: 36,
      dataRowMinHeight: 40,
      dataRowMaxHeight: 46,
      columns: const [
        DataColumn(label: Text('TEAM', style: TextStyle(fontSize: 11))),
        DataColumn(label: Text('P', style: TextStyle(fontSize: 11)), numeric: true),
        DataColumn(label: Text('W', style: TextStyle(fontSize: 11)), numeric: true),
        DataColumn(label: Text('D', style: TextStyle(fontSize: 11)), numeric: true),
        DataColumn(label: Text('L', style: TextStyle(fontSize: 11)), numeric: true),
        DataColumn(label: Text('GF', style: TextStyle(fontSize: 11)), numeric: true),
        DataColumn(label: Text('GA', style: TextStyle(fontSize: 11)), numeric: true),
        DataColumn(label: Text('GD', style: TextStyle(fontSize: 11)), numeric: true),
        DataColumn(
          label: Text(
            'PTS',
            style: TextStyle(
              fontSize: 11,
              color: AppColors.goldBright,
              fontWeight: FontWeight.w900,
            ),
          ),
          numeric: true,
        ),
      ],
      rows: teams.map((t) {
        return DataRow(
          cells: [
            DataCell(
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  ClubLogoAvatar(
                    clubName: t.teamName,
                    resolvedLogoUrl: resolveUrl(t.logoUrl),
                    size: 22,
                  ),
                  const SizedBox(width: 8),
                  Text(
                    t.teamName,
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
            ),
            DataCell(Text('${t.played}', style: const TextStyle(fontSize: 12))),
            DataCell(Text('${t.won}', style: const TextStyle(fontSize: 12))),
            DataCell(Text('${t.drawn}', style: const TextStyle(fontSize: 12))),
            DataCell(Text('${t.lost}', style: const TextStyle(fontSize: 12))),
            DataCell(Text('${t.goalsFor}', style: const TextStyle(fontSize: 12))),
            DataCell(
                Text('${t.goalsAgainst}', style: const TextStyle(fontSize: 12))),
            DataCell(Text(t.goalDifferenceDisplay,
                style: const TextStyle(fontSize: 12))),
            DataCell(
              Text(
                '${t.points}',
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w900,
                  color: AppColors.goldBright,
                ),
              ),
            ),
          ],
        );
      }).toList(),
    );
  }
}
