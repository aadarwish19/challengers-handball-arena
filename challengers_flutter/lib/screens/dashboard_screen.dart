import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../models/models.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/challengers_widgets.dart';

class DashboardScreen extends StatefulWidget {
  final AppState appState;
  final void Function(int tabIndex) onNavigateTab;

  const DashboardScreen({
    super.key,
    required this.appState,
    required this.onNavigateTab,
  });

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  late Future<DashboardSummary> _summaryFuture;

  @override
  void initState() {
    super.initState();
    _reload();
  }

  @override
  void didUpdateWidget(covariant DashboardScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    _reload();
  }

  void _reload() {
    _summaryFuture = widget.appState.repository.getDashboardSummary();
  }

  @override
  Widget build(BuildContext context) {
    final fallbackDate = DateFormat('EEEE, MMMM d, yyyy').format(DateTime.now());

    return RefreshIndicator(
      color: AppColors.gold,
      onRefresh: () async {
        setState(_reload);
        await _summaryFuture;
      },
      child: ListView(
        padding: const EdgeInsets.all(24),
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'SYSTEM CONTROL CENTER',
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1.0,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Select a module below to manage clubs, tournament categories, or daily match schedules.',
                      style: TextStyle(
                        fontSize: 12,
                        color: AppColors.textSecondary.withOpacity(0.9),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 24),
          FutureBuilder<DashboardSummary>(
            future: _summaryFuture,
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
                  borderColor: AppColors.danger.withOpacity(0.4),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Unable to load dashboard stats',
                        style: TextStyle(
                          color: AppColors.danger,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        snapshot.error.toString(),
                        style: const TextStyle(
                          color: AppColors.textSecondary,
                          fontSize: 12,
                        ),
                      ),
                      const SizedBox(height: 12),
                      Wrap(
                        spacing: 10,
                        children: [
                          ElevatedButton(
                            onPressed: () => setState(_reload),
                            child: const Text('RETRY'),
                          ),
                          OutlinedButton(
                            onPressed: () async {
                              await showConnectionSettingsDialog(
                                context,
                                widget.appState,
                              );
                              if (mounted) setState(_reload);
                            },
                            child: const Text('CONNECTION SETTINGS'),
                          ),
                        ],
                      ),
                    ],
                  ),
                );
              }

              final data = snapshot.data!;
              return Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    data.serverDate.isNotEmpty ? data.serverDate : fallbackDate,
                    style: const TextStyle(
                      color: AppColors.gold,
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 16),
                  LayoutBuilder(
                    builder: (context, constraints) {
                      final isWide = constraints.maxWidth >= 780;
                      final cards = [
                        _DashboardCard(
                          badge: 'ACADEMIES',
                          badgeColor: AppColors.gold,
                          title: '${data.clubsCount} Clubs',
                          subtitle:
                              'Manage registered club logos, locations, and age divisions.',
                          actionLabel: 'Open Clubs Manager →',
                          icon: Icons.shield_outlined,
                          onTap: () => widget.onNavigateTab(1),
                        ),
                        _DashboardCard(
                          badge: 'BRACKETS',
                          badgeColor: AppColors.gold,
                          title: '${data.tournamentsCount} Tournaments',
                          subtitle:
                              'Manage Boys & Girls divisions across 2014, 2012, 2010, 2008 & 1st Team.',
                          actionLabel: 'Open Tournaments Manager →',
                          icon: Icons.emoji_events_outlined,
                          onTap: () => widget.onNavigateTab(2),
                        ),
                        _DashboardCard(
                          badge: 'LIVE SCHEDULE',
                          badgeColor: AppColors.danger,
                          title: '${data.fixturesTodayCount} Matches Today',
                          subtitle:
                              "Track today's scheduled match fixtures, live scores, and statuses.",
                          actionLabel: 'Open Fixtures of the Day →',
                          icon: Icons.sports_soccer_outlined,
                          onTap: () => widget.onNavigateTab(3),
                        ),
                      ];

                      if (isWide) {
                        return Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            for (int i = 0; i < cards.length; i++) ...[
                              Expanded(child: cards[i]),
                              if (i < cards.length - 1)
                                const SizedBox(width: 18),
                            ],
                          ],
                        );
                      }

                      return Column(
                        children: [
                          for (int i = 0; i < cards.length; i++) ...[
                            cards[i],
                            if (i < cards.length - 1)
                              const SizedBox(height: 16),
                          ],
                        ],
                      );
                    },
                  ),
                ],
              );
            },
          ),
        ],
      ),
    );
  }
}

class _DashboardCard extends StatelessWidget {
  final String badge;
  final Color badgeColor;
  final String title;
  final String subtitle;
  final String actionLabel;
  final IconData icon;
  final VoidCallback onTap;

  const _DashboardCard({
    required this.badge,
    required this.badgeColor,
    required this.title,
    required this.subtitle,
    required this.actionLabel,
    required this.icon,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GoldGlowCard(
      onTap: onTap,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: badgeColor.withOpacity(0.12),
                  borderRadius: BorderRadius.circular(999),
                  border: Border.all(color: badgeColor.withOpacity(0.35)),
                ),
                child: Text(
                  badge,
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.8,
                    color: badgeColor,
                  ),
                ),
              ),
              Icon(icon, color: AppColors.gold.withOpacity(0.8), size: 22),
            ],
          ),
          const SizedBox(height: 16),
          Text(
            title,
            style: const TextStyle(
              fontSize: 24,
              fontWeight: FontWeight.w900,
              color: AppColors.textPrimary,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            subtitle,
            style: const TextStyle(
              fontSize: 12,
              color: AppColors.textSecondary,
              height: 1.4,
            ),
          ),
          const SizedBox(height: 18),
          const Divider(color: AppColors.border),
          const SizedBox(height: 10),
          Text(
            actionLabel,
            style: const TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: AppColors.gold,
            ),
          ),
        ],
      ),
    );
  }
}
