import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../models/models.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/challengers_widgets.dart';

class FixturesScreen extends StatefulWidget {
  final AppState appState;

  const FixturesScreen({super.key, required this.appState});

  @override
  State<FixturesScreen> createState() => _FixturesScreenState();
}

class _FixturesScreenState extends State<FixturesScreen> {
  late Future<List<MatchFixture>> _fixturesFuture;

  @override
  void initState() {
    super.initState();
    _reload();
  }

  @override
  void didUpdateWidget(covariant FixturesScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    _reload();
  }

  void _reload() {
    _fixturesFuture = widget.appState.repository.getFixturesToday();
  }

  @override
  Widget build(BuildContext context) {
    final repo = widget.appState.repository;

    return RefreshIndicator(
      color: AppColors.gold,
      onRefresh: () async {
        setState(_reload);
        await _fixturesFuture;
      },
      child: ListView(
        padding: const EdgeInsets.all(24),
        children: [
          const Text(
            'Fixtures of the Day',
            style: TextStyle(fontSize: 22, fontWeight: FontWeight.w900),
          ),
          const SizedBox(height: 4),
          const Text(
            "Today's schedule, live scores, and match results.",
            style: TextStyle(fontSize: 12, color: AppColors.textSecondary),
          ),
          const SizedBox(height: 20),
          FutureBuilder<List<MatchFixture>>(
            future: _fixturesFuture,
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
                    'Error loading fixtures: ${snapshot.error}',
                    style: const TextStyle(color: AppColors.danger),
                  ),
                );
              }

              final fixtures = snapshot.data ?? const [];
              if (fixtures.isEmpty) {
                return const GoldGlowCard(
                  child: Padding(
                    padding: EdgeInsets.all(24),
                    child: Center(
                      child: Text(
                        'No match fixtures scheduled for today.',
                        style: TextStyle(color: AppColors.textMuted),
                      ),
                    ),
                  ),
                );
              }

              return GoldGlowCard(
                padding: EdgeInsets.zero,
                child: ListView.separated(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: fixtures.length,
                  separatorBuilder: (_, __) =>
                      const Divider(color: AppColors.border, height: 1),
                  itemBuilder: (context, index) {
                    final m = fixtures[index];
                    final dt = DateTime.tryParse(m.matchDate);
                    final timeStr =
                        dt != null ? DateFormat('HH:mm').format(dt) : m.matchDate;

                    return Padding(
                      padding: const EdgeInsets.all(16),
                      child: Wrap(
                        alignment: WrapAlignment.spaceBetween,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        spacing: 12,
                        runSpacing: 10,
                        children: [
                          SizedBox(
                            width: 190,
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  timeStr,
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: AppColors.textSecondary,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  m.tournamentName,
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: AppColors.goldBright,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              ClubLogoAvatar(
                                clubName: m.homeTeam,
                                resolvedLogoUrl: repo.resolveImageUrl(m.homeLogo),
                                size: 28,
                              ),
                              const SizedBox(width: 8),
                              Text(
                                m.homeTeam,
                                style: const TextStyle(
                                  fontWeight: FontWeight.w800,
                                  fontSize: 13,
                                ),
                              ),
                              Container(
                                margin:
                                    const EdgeInsets.symmetric(horizontal: 12),
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 12,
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
                                  '${m.homeScore} - ${m.awayScore}',
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w900,
                                    color: AppColors.goldBright,
                                  ),
                                ),
                              ),
                              Text(
                                m.awayTeam,
                                style: const TextStyle(
                                  fontWeight: FontWeight.w800,
                                  fontSize: 13,
                                ),
                              ),
                              const SizedBox(width: 8),
                              ClubLogoAvatar(
                                clubName: m.awayTeam,
                                resolvedLogoUrl: repo.resolveImageUrl(m.awayLogo),
                                size: 28,
                              ),
                            ],
                          ),
                          StatusBadge(status: m.matchStatus),
                        ],
                      ),
                    );
                  },
                ),
              );
            },
          ),
        ],
      ),
    );
  }
}
