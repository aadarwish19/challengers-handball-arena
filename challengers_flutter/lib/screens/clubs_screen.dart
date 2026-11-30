import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import '../models/models.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/challengers_widgets.dart';
import 'club_profile_screen.dart';

class ClubsScreen extends StatefulWidget {
  final AppState appState;

  const ClubsScreen({super.key, required this.appState});

  @override
  State<ClubsScreen> createState() => _ClubsScreenState();
}

class _ClubsScreenState extends State<ClubsScreen> {
  static const List<String> _availableGenerations = [
    '1st team',
    '2008',
    '2010',
    '2012',
    '2014',
  ];

  late Future<List<Club>> _clubsFuture;

  @override
  void initState() {
    super.initState();
    _reload();
  }

  @override
  void didUpdateWidget(covariant ClubsScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    _reload();
  }

  void _reload() {
    _clubsFuture = widget.appState.repository.getClubs();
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

  Future<void> _openClubForm({Club? existing}) async {
    final isEdit = existing != null;
    final nameCtrl = TextEditingController(text: existing?.clubName ?? '');
    final locationCtrl = TextEditingController(text: existing?.location ?? '');
    String gender = existing?.gender ?? 'Boys';
    if (!['Boys', 'Girls', 'Boys & Girls'].contains(gender)) {
      gender = 'Boys';
    }
    final selectedGens = <String>{
      if (existing != null) ...existing.generationsList,
    };
    Uint8List? logoBytes;
    String? logoExt;
    String? pickedName;

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: Text(
            isEdit ? 'EDIT CLUB DETAILS' : 'REGISTER NEW CLUB',
            style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
          ),
          content: SizedBox(
            width: 420,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  TextField(
                    controller: nameCtrl,
                    decoration: const InputDecoration(
                      labelText: 'CLUB NAME',
                      hintText: 'e.g. Zamalek SC, Al Ahly',
                    ),
                  ),
                  const SizedBox(height: 14),
                  TextField(
                    controller: locationCtrl,
                    decoration: const InputDecoration(
                      labelText: 'LOCATION / HOME GROUND',
                      hintText: 'e.g. Cairo Stadium Arena',
                    ),
                  ),
                  const SizedBox(height: 14),
                  DropdownButtonFormField<String>(
                    value: gender,
                    decoration:
                        const InputDecoration(labelText: 'DIVISION / GENDER'),
                    items: const [
                      DropdownMenuItem(value: 'Boys', child: Text('Boys')),
                      DropdownMenuItem(value: 'Girls', child: Text('Girls')),
                      DropdownMenuItem(
                        value: 'Boys & Girls',
                        child: Text('Boys & Girls'),
                      ),
                    ],
                    onChanged: (v) =>
                        setDialogState(() => gender = v ?? 'Boys'),
                  ),
                  const SizedBox(height: 14),
                  const Text(
                    'ALLOWED GENERATIONS',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: AppColors.textSecondary,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: AppColors.bgDark,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: AppColors.border),
                    ),
                    child: Wrap(
                      spacing: 8,
                      runSpacing: 6,
                      children: _availableGenerations.map((gen) {
                        final checked = selectedGens.contains(gen);
                        return FilterChip(
                          label: Text(
                            gen,
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                              color: checked
                                  ? AppColors.bgDark
                                  : AppColors.goldBright,
                            ),
                          ),
                          selected: checked,
                          selectedColor: AppColors.gold,
                          backgroundColor: AppColors.surface,
                          checkmarkColor: AppColors.bgDark,
                          onSelected: (v) {
                            setDialogState(() {
                              if (v) {
                                selectedGens.add(gen);
                              } else {
                                selectedGens.remove(gen);
                              }
                            });
                          },
                        );
                      }).toList(),
                    ),
                  ),
                  if (!isEdit) ...[
                    const SizedBox(height: 14),
                    Row(
                      children: [
                        OutlinedButton.icon(
                          onPressed: () async {
                            final picker = ImagePicker();
                            final file = await picker.pickImage(
                              source: ImageSource.gallery,
                              maxWidth: 512,
                            );
                            if (file != null) {
                              final bytes = await file.readAsBytes();
                              final ext = file.name.contains('.')
                                  ? file.name.split('.').last
                                  : 'png';
                              setDialogState(() {
                                logoBytes = bytes;
                                logoExt = ext;
                                pickedName = file.name;
                              });
                            }
                          },
                          icon: const Icon(Icons.upload_file, size: 18),
                          label: const Text('UPLOAD CLUB LOGO'),
                        ),
                        const SizedBox(width: 10),
                        if (pickedName != null)
                          Expanded(
                            child: Text(
                              pickedName!,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 11,
                                color: AppColors.goldBright,
                              ),
                            ),
                          ),
                      ],
                    ),
                  ],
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
                if (nameCtrl.text.trim().isEmpty ||
                    locationCtrl.text.trim().isEmpty) {
                  _showSnack(
                    'Club name and location are required.',
                    isError: true,
                  );
                  return;
                }
                final gens = selectedGens.isEmpty
                    ? ['2014']
                    : _availableGenerations
                        .where(selectedGens.contains)
                        .toList();
                try {
                  if (isEdit) {
                    await widget.appState.repository.editClub(
                      id: existing.id,
                      clubName: nameCtrl.text.trim(),
                      location: locationCtrl.text.trim(),
                      gender: gender,
                      generations: gens,
                    );
                    _showSnack('Club updated successfully!');
                  } else {
                    await widget.appState.repository.addClub(
                      clubName: nameCtrl.text.trim(),
                      location: locationCtrl.text.trim(),
                      gender: gender,
                      generations: gens,
                      logoBytes: logoBytes,
                      logoExtension: logoExt,
                    );
                    _showSnack('Club registered successfully!');
                  }
                  if (ctx.mounted) Navigator.pop(ctx);
                  if (mounted) setState(_reload);
                } catch (e) {
                  _showSnack(e.toString(), isError: true);
                }
              },
              child: Text(isEdit ? 'UPDATE CLUB' : 'SAVE CLUB'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _confirmDelete(Club club) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete Club?'),
        content: Text(
          'Are you sure you want to delete "${club.clubName}"?',
        ),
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

    if (confirmed == true) {
      try {
        await widget.appState.repository.deleteClub(club.id);
        _showSnack('Club deleted.');
        setState(_reload);
      } catch (e) {
        _showSnack(e.toString(), isError: true);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final repo = widget.appState.repository;

    return RefreshIndicator(
      color: AppColors.gold,
      onRefresh: () async {
        setState(_reload);
        await _clubsFuture;
      },
      child: ListView(
        padding: const EdgeInsets.all(24),
        children: [
          GoldGlowCard(
            child: Wrap(
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: 16,
              runSpacing: 12,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: AppColors.gold.withOpacity(0.12),
                        borderRadius: BorderRadius.circular(999),
                        border:
                            Border.all(color: AppColors.gold.withOpacity(0.35)),
                      ),
                      child: const Text(
                        'GLOBAL DIRECTORY',
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w800,
                          color: AppColors.goldBright,
                        ),
                      ),
                    ),
                    const SizedBox(height: 8),
                    const Text(
                      'Registered Clubs & Teams',
                      style: TextStyle(
                        fontSize: 22,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                  ],
                ),
                ElevatedButton.icon(
                  onPressed: () => _openClubForm(),
                  icon: const Icon(Icons.add, size: 18),
                  label: const Text('REGISTER NEW CLUB'),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),
          FutureBuilder<List<Club>>(
            future: _clubsFuture,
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
                    'Error loading clubs: ${snapshot.error}',
                    style: const TextStyle(color: AppColors.danger),
                  ),
                );
              }

              final clubs = snapshot.data ?? const [];
              if (clubs.isEmpty) {
                return const GoldGlowCard(
                  child: Padding(
                    padding: EdgeInsets.all(24),
                    child: Center(
                      child: Text(
                        'No clubs registered yet. Tap "Register New Club" to add one.',
                        style: TextStyle(color: AppColors.textMuted),
                      ),
                    ),
                  ),
                );
              }

              return GoldGlowCard(
                padding: EdgeInsets.zero,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Padding(
                      padding: const EdgeInsets.all(18),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Text(
                            'ALL CLUBS & ASSIGNED GENERATIONS',
                            style: TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 0.7,
                            ),
                          ),
                          Text(
                            'Total Clubs: ${clubs.length}',
                            style: const TextStyle(
                              fontSize: 12,
                              color: AppColors.textSecondary,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const Divider(color: AppColors.border, height: 1),
                    ListView.separated(
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      itemCount: clubs.length,
                      separatorBuilder: (_, __) =>
                          const Divider(color: AppColors.border, height: 1),
                      itemBuilder: (context, index) {
                        final club = clubs[index];
                        final logoUrl = repo.resolveImageUrl(club.logoUrl);

                        return Padding(
                          padding: const EdgeInsets.all(16),
                          child: Wrap(
                            alignment: WrapAlignment.spaceBetween,
                            crossAxisAlignment: WrapCrossAlignment.center,
                            spacing: 12,
                            runSpacing: 12,
                            children: [
                              Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  ClubLogoAvatar(
                                    clubName: club.clubName,
                                    resolvedLogoUrl: logoUrl,
                                    size: 44,
                                  ),
                                  const SizedBox(width: 12),
                                  Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        club.clubName,
                                        style: const TextStyle(
                                          fontWeight: FontWeight.w800,
                                          fontSize: 14,
                                        ),
                                      ),
                                      const SizedBox(height: 2),
                                      Text(
                                        '📍 ${club.location} • ${club.gender}',
                                        style: const TextStyle(
                                          fontSize: 12,
                                          color: AppColors.textSecondary,
                                        ),
                                      ),
                                      const SizedBox(height: 6),
                                      Wrap(
                                        spacing: 6,
                                        runSpacing: 4,
                                        children: club.generationsList
                                            .map(
                                              (g) => Container(
                                                padding:
                                                    const EdgeInsets.symmetric(
                                                  horizontal: 8,
                                                  vertical: 2,
                                                ),
                                                decoration: BoxDecoration(
                                                  color: AppColors.gold
                                                      .withOpacity(0.12),
                                                  borderRadius:
                                                      BorderRadius.circular(6),
                                                  border: Border.all(
                                                    color: AppColors.gold
                                                        .withOpacity(0.3),
                                                  ),
                                                ),
                                                child: Text(
                                                  g,
                                                  style: const TextStyle(
                                                    fontSize: 10,
                                                    fontWeight: FontWeight.w700,
                                                    color: AppColors.goldBright,
                                                  ),
                                                ),
                                              ),
                                            )
                                            .toList(),
                                      ),
                                    ],
                                  ),
                                ],
                              ),
                              Wrap(
                                spacing: 8,
                                children: [
                                  OutlinedButton(
                                    onPressed: () {
                                      Navigator.of(context).push(
                                        MaterialPageRoute(
                                          builder: (_) => ClubProfileScreen(
                                            appState: widget.appState,
                                            clubId: club.id,
                                          ),
                                        ),
                                      );
                                    },
                                    style: OutlinedButton.styleFrom(
                                      foregroundColor: AppColors.goldBright,
                                      side: BorderSide(
                                        color: AppColors.gold.withOpacity(0.4),
                                      ),
                                    ),
                                    child: const Text('VIEW'),
                                  ),
                                  OutlinedButton(
                                    onPressed: () =>
                                        _openClubForm(existing: club),
                                    child: const Text('EDIT'),
                                  ),
                                  OutlinedButton(
                                    onPressed: () => _confirmDelete(club),
                                    style: OutlinedButton.styleFrom(
                                      foregroundColor: AppColors.danger,
                                      side: BorderSide(
                                        color:
                                            AppColors.danger.withOpacity(0.35),
                                      ),
                                    ),
                                    child: const Text('DELETE'),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        );
                      },
                    ),
                  ],
                ),
              );
            },
          ),
        ],
      ),
    );
  }
}
