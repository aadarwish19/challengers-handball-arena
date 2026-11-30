import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../models/models.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/challengers_widgets.dart';

class ClubProfileScreen extends StatefulWidget {
  final AppState appState;
  final int clubId;

  const ClubProfileScreen({
    super.key,
    required this.appState,
    required this.clubId,
  });

  @override
  State<ClubProfileScreen> createState() => _ClubProfileScreenState();
}

class _ClubProfileScreenState extends State<ClubProfileScreen> {
  String? _selectedGeneration;
  String _selectedDivision = 'Boys';
  late Future<ClubProfileData> _profileFuture;

  @override
  void initState() {
    super.initState();
    _reload();
  }

  void _reload() {
    _profileFuture = widget.appState.repository.getClubProfile(
      clubId: widget.clubId,
      generation: _selectedGeneration,
      division: _selectedDivision,
    );
  }

  @override
  Widget build(BuildContext context) {
    final repo = widget.appState.repository;

    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'CLUB PROFILE & STANDINGS',
          style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
        ),
      ),
      body: FutureBuilder<ClubProfileData>(
        future: _profileFuture,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(
              child: CircularProgressIndicator(color: AppColors.gold),
            );
          }
          if (snapshot.hasError) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Text(
                  'Failed to load club profile: ${snapshot.error}',
                  style: const TextStyle(color: AppColors.danger),
                ),
              ),
            );
          }

          final data = snapshot.data!;
          final club = data.club;
          final currentGen = data.selectedGeneration;
          final currentDiv = data.selectedDivision;

          return ListView(
            padding: const EdgeInsets.all(20),
            children: [
              // Header Banner
              GoldGlowCard(
                child: Wrap(
                  alignment: WrapAlignment.spaceBetween,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  spacing: 16,
                  runSpacing: 16,
                  children: [
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        ClubLogoAvatar(
                          clubName: club.clubName,
                          resolvedLogoUrl: repo.resolveImageUrl(club.logoUrl),
                          size: 68,
                        ),
                        const SizedBox(width: 16),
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
                                border: Border.all(
                                  color: AppColors.gold.withOpacity(0.35),
                                ),
                              ),
                              child: Text(
                                '📍 ${club.location}',
                                style: const TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w700,
                                  color: AppColors.goldBright,
                                ),
                              ),
                            ),
                            const SizedBox(height: 6),
                            Text(
                              club.clubName,
                              style: const TextStyle(
                                fontSize: 22,
                                fontWeight: FontWeight.w900,
                              ),
                            ),
                            Text(
                              'Default Division: ${club.gender}',
                              style: const TextStyle(
                                fontSize: 12,
                                color: AppColors.textSecondary,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                    Wrap(
                      spacing: 10,
                      runSpacing: 10,
                      children: [
                        _SegmentedToggle(
                          options: const ['Boys', 'Girls'],
                          selected: currentDiv,
                          onSelected: (val) {
                            setState(() {
                              _selectedDivision = val;
                              _selectedGeneration = currentGen;
                              _reload();
                            });
                          },
                        ),
                        _SegmentedToggle(
                          options: data.allowedGenerations,
                          selected: currentGen,
                          onSelected: (val) {
                            setState(() {
                              _selectedGeneration = val;
                              _reload();
                            });
                          },
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              Text(
                '📊 STATISTICS FOR: $currentDiv DIVISION • CATEGORY: $currentGen',
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w800,
                  color: AppColors.goldBright,
                  letterSpacing: 0.6,
                ),
              ),
              const SizedBox(height: 16),
              LayoutBuilder(
                builder: (context, constraints) {
                  final standingsCard = _StandingsCard(
                    clubName: club.clubName,
                    division: currentDiv,
                    generation: currentGen,
                    standings: data.standings,
                    resolveUrl: repo.resolveImageUrl,
                  );
                  final matchesCard = _MatchesCard(
                    clubName: club.clubName,
                    division: currentDiv,
                    generation: currentGen,
                    matches: data.matches,
                    resolveUrl: repo.resolveImageUrl,
                  );

                  if (constraints.maxWidth >= 900) {
                    return Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(child: standingsCard),
                        const SizedBox(width: 20),
                        Expanded(child: matchesCard),
                      ],
                    );
                  }
                  return Column(
                    children: [
                      standingsCard,
                      const SizedBox(height: 20),
                      matchesCard,
                    ],
                  );
                },
              ),
            ],
          );
        },
      ),
    );
  }
}

class _SegmentedToggle extends StatelessWidget {
  final List<String> options;
  final String selected;
  final ValueChanged<String> onSelected;

  const _SegmentedToggle({
    required this.options,
    required this.selected,
    required this.onSelected,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: AppColors.bgDark,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppColors.border),
      ),
      child: Wrap(
        spacing: 4,
        children: options.map((opt) {
          final isSelected = opt.toLowerCase() == selected.toLowerCase();
          return InkWell(
            borderRadius: BorderRadius.circular(8),
            onTap: () => onSelected(opt),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              decoration: BoxDecoration(
                color: isSelected ? AppColors.gold : Colors.transparent,
                borderRadius: BorderRadius.circular(8),
              ),
              child: Text(
                opt.toUpperCase(),
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                  color: isSelected
                      ? AppColors.bgDark
                      : AppColors.textSecondary,
                ),
              ),
            ),
          );
        }).toList(),
      ),
    );
  }
}

class _StandingsCard extends StatelessWidget {
  final String clubName;
  final String division;
  final String generation;
  final List<StandingRow> standings;
  final String Function(String) resolveUrl;

  const _StandingsCard({
    required this.clubName,
    required this.division,
    required this.generation,
    required this.standings,
    required this.resolveUrl,
  });

  @override
  Widget build(BuildContext context) {
    return GoldGlowCard(
      padding: EdgeInsets.zero,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  '🏆 GROUP STANDINGS',
                  style: TextStyle(fontSize: 13, fontWeight: FontWeight.w800),
                ),
                Text(
                  '$division - $generation',
                  style: const TextStyle(
                    fontSize: 12,
                    color: AppColors.textSecondary,
                  ),
                ),
              ],
            ),
          ),
          const Divider(color: AppColors.border, height: 1),
          if (standings.isEmpty)
            Padding(
              padding: const EdgeInsets.all(24),
              child: Center(
                child: Text(
                  'No standings records found for $division / $generation.',
                  style: const TextStyle(
                    fontSize: 12,
                    color: AppColors.textMuted,
                  ),
                ),
              ),
            )
          else
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: DataTable(
                columnSpacing: 16,
                headingRowColor: WidgetStateProperty.all(AppColors.bgDark),
                columns: const [
                  DataColumn(label: Text('TEAM')),
                  DataColumn(label: Text('P'), numeric: true),
                  DataColumn(label: Text('W'), numeric: true),
                  DataColumn(label: Text('D'), numeric: true),
                  DataColumn(label: Text('L'), numeric: true),
                  DataColumn(label: Text('GD'), numeric: true),
                  DataColumn(label: Text('PTS'), numeric: true),
                ],
                rows: [
                  for (int i = 0; i < standings.length; i++)
                    _buildRow(i + 1, standings[i]),
                ],
              ),
            ),
        ],
      ),
    );
  }

  DataRow _buildRow(int rank, StandingRow row) {
    final isCurrent =
        row.teamName.toLowerCase() == clubName.toLowerCase();
    return DataRow(
      color: isCurrent
          ? WidgetStateProperty.all(AppColors.gold.withOpacity(0.1))
          : null,
      cells: [
        DataCell(
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                '$rank.',
                style: const TextStyle(color: AppColors.textSecondary),
              ),
              const SizedBox(width: 8),
              ClubLogoAvatar(
                clubName: row.teamName,
                resolvedLogoUrl: resolveUrl(row.logoUrl),
                size: 24,
              ),
              const SizedBox(width: 8),
              Text(
                row.teamName,
                style: TextStyle(
                  fontWeight: FontWeight.w700,
                  color: isCurrent
                      ? AppColors.goldBright
                      : AppColors.textPrimary,
                ),
              ),
              if (isCurrent) ...[
                const SizedBox(width: 6),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 6,
                    vertical: 2,
                  ),
                  decoration: BoxDecoration(
                    color: AppColors.gold,
                    borderRadius: BorderRadius.circular(4),
                  ),
                  child: const Text(
                    'THIS CLUB',
                    style: TextStyle(
                      fontSize: 9,
                      fontWeight: FontWeight.w900,
                      color: AppColors.bgDark,
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
        DataCell(Text('${row.played}')),
        DataCell(
          Text('${row.won}', style: const TextStyle(color: AppColors.success)),
        ),
        DataCell(
          Text('${row.drawn}',
              style: const TextStyle(color: AppColors.goldBright)),
        ),
        DataCell(
          Text('${row.lost}', style: const TextStyle(color: AppColors.danger)),
        ),
        DataCell(Text(row.goalDifferenceDisplay)),
        DataCell(
          Text(
            '${row.points}',
            style: const TextStyle(
              fontWeight: FontWeight.w900,
              color: AppColors.goldBright,
            ),
          ),
        ),
      ],
    );
  }
}

class _MatchesCard extends StatelessWidget {
  final String clubName;
  final String division;
  final String generation;
  final List<MatchFixture> matches;
  final String Function(String) resolveUrl;

  const _MatchesCard({
    required this.clubName,
    required this.division,
    required this.generation,
    required this.matches,
    required this.resolveUrl,
  });

  @override
  Widget build(BuildContext context) {
    return GoldGlowCard(
      padding: EdgeInsets.zero,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  '⚽ CLUB MATCHES',
                  style: TextStyle(fontSize: 13, fontWeight: FontWeight.w800),
                ),
                Text(
                  '$division - $generation',
                  style: const TextStyle(
                    fontSize: 12,
                    color: AppColors.textSecondary,
                  ),
                ),
              ],
            ),
          ),
          const Divider(color: AppColors.border, height: 1),
          if (matches.isEmpty)
            Padding(
              padding: const EdgeInsets.all(24),
              child: Center(
                child: Text(
                  'No match results available for $division / $generation.',
                  style: const TextStyle(
                    fontSize: 12,
                    color: AppColors.textMuted,
                  ),
                ),
              ),
            )
          else
            ListView.separated(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: matches.length,
              separatorBuilder: (_, __) =>
                  const Divider(color: AppColors.border, height: 1),
              itemBuilder: (context, index) {
                final m = matches[index];
                final parsedDate = DateTime.tryParse(m.matchDate);
                final dateLabel = parsedDate != null
                    ? DateFormat('MMM d').format(parsedDate)
                    : m.matchDate;

                return Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 12,
                  ),
                  child: Row(
                    children: [
                      SizedBox(
                        width: 50,
                        child: Text(
                          dateLabel,
                          style: const TextStyle(
                            fontSize: 11,
                            color: AppColors.textMuted,
                          ),
                        ),
                      ),
                      Expanded(
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.end,
                          children: [
                            Flexible(
                              child: Text(
                                m.homeTeam,
                                textAlign: TextAlign.right,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: m.homeTeam.toLowerCase() ==
                                          clubName.toLowerCase()
                                      ? FontWeight.w900
                                      : FontWeight.w600,
                                  color: m.homeTeam.toLowerCase() ==
                                          clubName.toLowerCase()
                                      ? AppColors.goldBright
                                      : AppColors.textPrimary,
                                ),
                              ),
                            ),
                            const SizedBox(width: 6),
                            ClubLogoAvatar(
                              clubName: m.homeTeam,
                              resolvedLogoUrl: resolveUrl(m.homeLogo),
                              size: 24,
                            ),
                          ],
                        ),
                      ),
                      Container(
                        margin: const EdgeInsets.symmetric(horizontal: 10),
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: AppColors.bgDark,
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(
                            color: AppColors.gold.withOpacity(0.35),
                          ),
                        ),
                        child: Text(
                          m.matchStatus == 'Scheduled'
                              ? 'vs'
                              : '${m.homeScore} - ${m.awayScore}',
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w900,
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
                              size: 24,
                            ),
                            const SizedBox(width: 6),
                            Flexible(
                              child: Text(
                                m.awayTeam,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: m.awayTeam.toLowerCase() ==
                                          clubName.toLowerCase()
                                      ? FontWeight.w900
                                      : FontWeight.w600,
                                  color: m.awayTeam.toLowerCase() ==
                                          clubName.toLowerCase()
                                      ? AppColors.goldBright
                                      : AppColors.textPrimary,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 8),
                      StatusBadge(status: m.matchStatus),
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
