import 'package:flutter/material.dart';
import '../models/models.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/challengers_widgets.dart';
import 'tournament_details_screen.dart';

class TournamentsScreen extends StatefulWidget {
  final AppState appState;

  const TournamentsScreen({super.key, required this.appState});

  @override
  State<TournamentsScreen> createState() => _TournamentsScreenState();
}

class _TournamentsScreenState extends State<TournamentsScreen> {
  String _activeDivision = 'Boys';
  final _searchCtrl = TextEditingController();
  late Future<List<Tournament>> _tournamentsFuture;

  @override
  void initState() {
    super.initState();
    _reload();
  }

  @override
  void didUpdateWidget(covariant TournamentsScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    _reload();
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  void _reload() {
    _tournamentsFuture = widget.appState.repository.getTournaments(
      division: _activeDivision,
      search: _searchCtrl.text.trim(),
    );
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

  Future<void> _openTournamentForm({Tournament? existing}) async {
    final isEdit = existing != null;
    final nameCtrl = TextEditingController(text: existing?.name ?? '');
    final maxTeamsCtrl =
        TextEditingController(text: '${existing?.maxTeams ?? 8}');
    final descCtrl = TextEditingController(text: existing?.description ?? '');

    String division = existing?.division ?? _activeDivision;
    String birthYear = existing?.birthYear ?? '2014';
    String formatType = existing?.formatType ?? 'Group Stage & Knockouts';
    String status = existing?.status ?? 'Active';

    const birthYears = ['2014', '2012', '2010', '2008', '1st Team'];
    const formats = [
      'Group Stage & Knockouts',
      'Group A & Group B',
      'Single Elimination',
    ];
    if (!birthYears.contains(birthYear)) birthYear = '2014';
    if (!formats.contains(formatType)) formatType = formats.first;

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: Text(
            isEdit ? 'EDIT TOURNAMENT' : 'CREATE GROUP TOURNAMENT',
            style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
          ),
          content: SizedBox(
            width: 430,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  TextField(
                    controller: nameCtrl,
                    decoration: const InputDecoration(
                      labelText: 'TOURNAMENT NAME',
                      hintText: "e.g. Challenger's Girls Cup",
                    ),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          value: division,
                          decoration:
                              const InputDecoration(labelText: 'DIVISION'),
                          items: const [
                            DropdownMenuItem(
                              value: 'Boys',
                              child: Text('Boys'),
                            ),
                            DropdownMenuItem(
                              value: 'Girls',
                              child: Text('Girls'),
                            ),
                          ],
                          onChanged: (v) =>
                              setDialogState(() => division = v ?? 'Boys'),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          value: birthYear,
                          decoration: const InputDecoration(
                            labelText: 'AGE GENERATION',
                          ),
                          items: birthYears
                              .map(
                                (b) => DropdownMenuItem(
                                  value: b,
                                  child: Text(b),
                                ),
                              )
                              .toList(),
                          onChanged: (v) =>
                              setDialogState(() => birthYear = v ?? '2014'),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        flex: 2,
                        child: DropdownButtonFormField<String>(
                          value: formatType,
                          isExpanded: true,
                          decoration: const InputDecoration(
                            labelText: 'FORMAT STRUCTURE',
                          ),
                          items: formats
                              .map(
                                (f) => DropdownMenuItem(
                                  value: f,
                                  child: Text(
                                    f,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ),
                              )
                              .toList(),
                          onChanged: (v) => setDialogState(
                            () => formatType = v ?? formats.first,
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: TextField(
                          controller: maxTeamsCtrl,
                          keyboardType: TextInputType.number,
                          decoration:
                              const InputDecoration(labelText: 'MAX TEAMS'),
                        ),
                      ),
                    ],
                  ),
                  if (isEdit) ...[
                    const SizedBox(height: 12),
                    DropdownButtonFormField<String>(
                      value: status,
                      decoration: const InputDecoration(labelText: 'STATUS'),
                      items: const [
                        DropdownMenuItem(
                          value: 'Active',
                          child: Text('Active'),
                        ),
                        DropdownMenuItem(
                          value: 'Upcoming',
                          child: Text('Upcoming'),
                        ),
                        DropdownMenuItem(
                          value: 'Finished',
                          child: Text('Finished'),
                        ),
                      ],
                      onChanged: (v) =>
                          setDialogState(() => status = v ?? 'Active'),
                    ),
                  ],
                  const SizedBox(height: 12),
                  TextField(
                    controller: descCtrl,
                    maxLines: 2,
                    decoration: const InputDecoration(
                      labelText: 'DESCRIPTION / GROUP DETAILS',
                      hintText:
                          'e.g. 2 Groups of 4 teams each, top 2 advance to knockouts.',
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
                if (nameCtrl.text.trim().isEmpty) {
                  _showSnack('Tournament name is required.', isError: true);
                  return;
                }
                final maxTeams = int.tryParse(maxTeamsCtrl.text.trim()) ?? 8;
                try {
                  if (isEdit) {
                    await widget.appState.repository.editTournament(
                      id: existing.id,
                      name: nameCtrl.text.trim(),
                      division: division,
                      birthYear: birthYear,
                      formatType: formatType,
                      maxTeams: maxTeams,
                      status: status,
                      description: descCtrl.text.trim(),
                    );
                    _showSnack('Tournament updated successfully!');
                  } else {
                    await widget.appState.repository.addTournament(
                      name: nameCtrl.text.trim(),
                      division: division,
                      birthYear: birthYear,
                      formatType: formatType,
                      maxTeams: maxTeams,
                      description: descCtrl.text.trim(),
                    );
                    _showSnack('Tournament created successfully!');
                  }
                  if (ctx.mounted) Navigator.pop(ctx);
                  if (mounted) {
                    setState(() {
                      _activeDivision = division;
                      _reload();
                    });
                  }
                } catch (e) {
                  _showSnack(e.toString(), isError: true);
                }
              },
              child: Text(isEdit ? 'UPDATE TOURNAMENT' : 'CREATE TOURNAMENT'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _confirmDelete(Tournament t) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete Tournament?'),
        content: Text('Delete tournament category "${t.name}"?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('CANCEL'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.danger,
              foregroundColor: Colors.white,
            ),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('DELETE'),
          ),
        ],
      ),
    );
    if (ok == true) {
      try {
        await widget.appState.repository.deleteTournament(t.id);
        _showSnack('Tournament deleted.');
        setState(_reload);
      } catch (e) {
        _showSnack(e.toString(), isError: true);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return RefreshIndicator(
      color: AppColors.gold,
      onRefresh: () async {
        setState(_reload);
        await _tournamentsFuture;
      },
      child: ListView(
        padding: const EdgeInsets.all(24),
        children: [
          Wrap(
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            spacing: 16,
            runSpacing: 12,
            children: [
              const Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Tournament Brackets & Group Stages',
                    style: TextStyle(fontSize: 22, fontWeight: FontWeight.w900),
                  ),
                  SizedBox(height: 4),
                  Text(
                    'Manage age generations, group formats, and knockout stages.',
                    style: TextStyle(
                      fontSize: 12,
                      color: AppColors.textSecondary,
                    ),
                  ),
                ],
              ),
              ElevatedButton.icon(
                onPressed: () => _openTournamentForm(),
                icon: const Icon(Icons.add, size: 18),
                label: const Text('CREATE TOURNAMENT'),
              ),
            ],
          ),
          const SizedBox(height: 20),
          Wrap(
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            spacing: 12,
            runSpacing: 12,
            children: [
              Container(
                padding: const EdgeInsets.all(4),
                decoration: BoxDecoration(
                  color: AppColors.surface,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: AppColors.border),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: ['Boys', 'Girls'].map((div) {
                    final selected = _activeDivision == div;
                    return InkWell(
                      borderRadius: BorderRadius.circular(8),
                      onTap: () {
                        setState(() {
                          _activeDivision = div;
                          _reload();
                        });
                      },
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 14,
                          vertical: 8,
                        ),
                        decoration: BoxDecoration(
                          color: selected ? AppColors.gold : Colors.transparent,
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(
                          '${div.toUpperCase()} DIVISION',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                            color: selected
                                ? AppColors.bgDark
                                : AppColors.textSecondary,
                          ),
                        ),
                      ),
                    );
                  }).toList(),
                ),
              ),
              SizedBox(
                width: 300,
                child: TextField(
                  controller: _searchCtrl,
                  onChanged: (_) => setState(_reload),
                  decoration: InputDecoration(
                    hintText: 'Search tournaments...',
                    prefixIcon: const Icon(
                      Icons.search,
                      size: 18,
                      color: AppColors.textMuted,
                    ),
                    suffixIcon: _searchCtrl.text.isNotEmpty
                        ? IconButton(
                            icon: const Icon(Icons.clear, size: 16),
                            onPressed: () {
                              _searchCtrl.clear();
                              setState(_reload);
                            },
                          )
                        : null,
                    isDense: true,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 20),
          FutureBuilder<List<Tournament>>(
            future: _tournamentsFuture,
            builder: (context, snapshot) {
              if (snapshot.connectionState == ConnectionState.waiting) {
                return const Center(
                  child: Padding(
                    padding: EdgeInsets.all(40),
                    child: CircularProgressIndicator(color: AppColors.gold),
                  ),
                );
              }
              if (snapshot.hasError) {
                return GoldGlowCard(
                  child: Text(
                    'Error loading tournaments: ${snapshot.error}',
                    style: const TextStyle(color: AppColors.danger),
                  ),
                );
              }

              final list = snapshot.data ?? const [];
              if (list.isEmpty) {
                return const GoldGlowCard(
                  child: Padding(
                    padding: EdgeInsets.all(24),
                    child: Center(
                      child: Text(
                        'No tournaments found for this division. Switch division or create a new tournament.',
                        style: TextStyle(color: AppColors.textMuted),
                      ),
                    ),
                  ),
                );
              }

              return LayoutBuilder(
                builder: (context, constraints) {
                  final columns = constraints.maxWidth >= 820 ? 2 : 1;
                  final itemWidth = columns == 2
                      ? (constraints.maxWidth - 18) / 2
                      : constraints.maxWidth;

                  return Wrap(
                    spacing: 18,
                    runSpacing: 18,
                    children: list.map((t) {
                      return SizedBox(
                        width: itemWidth,
                        child: GoldGlowCard(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Container(
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 10,
                                            vertical: 4,
                                          ),
                                          decoration: BoxDecoration(
                                            color:
                                                AppColors.gold.withOpacity(0.12),
                                            borderRadius:
                                                BorderRadius.circular(999),
                                            border: Border.all(
                                              color: AppColors.gold
                                                  .withOpacity(0.35),
                                            ),
                                          ),
                                          child: Text(
                                            '${t.division.toUpperCase()} • CATEGORY: ${t.birthYear.toUpperCase()}',
                                            style: const TextStyle(
                                              fontSize: 10,
                                              fontWeight: FontWeight.w800,
                                              color: AppColors.goldBright,
                                            ),
                                          ),
                                        ),
                                        const SizedBox(height: 10),
                                        Text(
                                          t.name,
                                          style: const TextStyle(
                                            fontSize: 18,
                                            fontWeight: FontWeight.w800,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                  StatusBadge(status: t.status),
                                ],
                              ),
                              const SizedBox(height: 10),
                              Text.rich(
                                TextSpan(
                                  text: 'Structure: ',
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: AppColors.textSecondary,
                                  ),
                                  children: [
                                    TextSpan(
                                      text: t.formatType,
                                      style: const TextStyle(
                                        color: AppColors.goldBright,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              if (t.description.isNotEmpty) ...[
                                const SizedBox(height: 6),
                                Text(
                                  t.description,
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: AppColors.textSecondary,
                                  ),
                                ),
                              ],
                              const SizedBox(height: 16),
                              SizedBox(
                                width: double.infinity,
                                child: ElevatedButton(
                                  onPressed: () {
                                    Navigator.of(context).push(
                                      MaterialPageRoute(
                                        builder: (_) =>
                                            TournamentDetailsScreen(
                                          appState: widget.appState,
                                          tournamentId: t.id,
                                        ),
                                      ),
                                    );
                                  },
                                  child:
                                      const Text('🏆 VIEW GROUPS & STANDINGS'),
                                ),
                              ),
                              const SizedBox(height: 14),
                              const Divider(color: AppColors.border),
                              const SizedBox(height: 8),
                              Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Text(
                                    'Teams: ${t.currentTeams} / ${t.maxTeams}',
                                    style: const TextStyle(
                                      fontSize: 12,
                                      color: AppColors.textSecondary,
                                    ),
                                  ),
                                  Row(
                                    children: [
                                      TextButton(
                                        onPressed: () =>
                                            _openTournamentForm(existing: t),
                                        child: const Text('EDIT'),
                                      ),
                                      TextButton(
                                        onPressed: () => _confirmDelete(t),
                                        style: TextButton.styleFrom(
                                          foregroundColor: AppColors.danger,
                                        ),
                                        child: const Text('DELETE'),
                                      ),
                                    ],
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      );
                    }).toList(),
                  );
                },
              );
            },
          ),
        ],
      ),
    );
  }
}
