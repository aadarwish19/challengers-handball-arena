import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/challengers_widgets.dart';
import 'clubs_screen.dart';
import 'dashboard_screen.dart';
import 'fixtures_screen.dart';
import 'tournaments_screen.dart';

class HomeShell extends StatefulWidget {
  final AppState appState;

  const HomeShell({super.key, required this.appState});

  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int _selectedIndex = 0;

  @override
  Widget build(BuildContext context) {
    final pages = [
      DashboardScreen(
        appState: widget.appState,
        onNavigateTab: (idx) => setState(() => _selectedIndex = idx),
      ),
      ClubsScreen(appState: widget.appState),
      TournamentsScreen(appState: widget.appState),
      FixturesScreen(appState: widget.appState),
    ];

    final todayLabel = DateFormat('EEEE, MMMM d, yyyy').format(DateTime.now());
    final initial = widget.appState.username.isNotEmpty
        ? widget.appState.username[0].toUpperCase()
        : 'A';

    return LayoutBuilder(
      builder: (context, constraints) {
        final isDesktop = constraints.maxWidth >= 840;

        return Scaffold(
          backgroundColor: AppColors.bgDark,
          bottomNavigationBar: isDesktop
              ? null
              : NavigationBar(
                  backgroundColor: AppColors.surface,
                  indicatorColor: AppColors.gold.withOpacity(0.18),
                  selectedIndex: _selectedIndex,
                  onDestinationSelected: (i) =>
                      setState(() => _selectedIndex = i),
                  destinations: const [
                    NavigationDestination(
                      icon: Icon(Icons.dashboard_outlined),
                      selectedIcon: Icon(Icons.dashboard, color: AppColors.gold),
                      label: 'Overview',
                    ),
                    NavigationDestination(
                      icon: Icon(Icons.shield_outlined),
                      selectedIcon: Icon(Icons.shield, color: AppColors.gold),
                      label: 'Clubs',
                    ),
                    NavigationDestination(
                      icon: Icon(Icons.emoji_events_outlined),
                      selectedIcon:
                          Icon(Icons.emoji_events, color: AppColors.gold),
                      label: 'Tournaments',
                    ),
                    NavigationDestination(
                      icon: Icon(Icons.sports_soccer_outlined),
                      selectedIcon:
                          Icon(Icons.sports_soccer, color: AppColors.gold),
                      label: 'Fixtures',
                    ),
                  ],
                ),
          body: Row(
            children: [
              if (isDesktop)
                _Sidebar(
                  selectedIndex: _selectedIndex,
                  onSelect: (i) => setState(() => _selectedIndex = i),
                  onSignOut: widget.appState.logout,
                ),
              Expanded(
                child: Column(
                  children: [
                    Container(
                      height: 74,
                      padding: const EdgeInsets.symmetric(horizontal: 20),
                      decoration: BoxDecoration(
                        color: AppColors.surface.withOpacity(0.85),
                        border: const Border(
                          bottom: BorderSide(color: AppColors.border),
                        ),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'Welcome back, Administrator',
                                style: TextStyle(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w700,
                                  color: AppColors.textSecondary,
                                ),
                              ),
                              Text(
                                todayLabel,
                                style: const TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w600,
                                  color: AppColors.gold,
                                ),
                              ),
                            ],
                          ),
                          Row(
                            children: [
                              InkWell(
                                borderRadius: BorderRadius.circular(10),
                                onTap: () => showConnectionSettingsDialog(
                                  context,
                                  widget.appState,
                                ),
                                child: Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 10,
                                    vertical: 6,
                                  ),
                                  decoration: BoxDecoration(
                                    color: AppColors.bgDark,
                                    borderRadius: BorderRadius.circular(10),
                                    border: Border.all(
                                      color: AppColors.gold.withOpacity(0.3),
                                    ),
                                  ),
                                  child: Row(
                                    children: [
                                      Icon(
                                        widget.appState.isDemoMode
                                            ? Icons.offline_bolt_outlined
                                            : Icons.cloud_done_outlined,
                                        size: 14,
                                        color: AppColors.goldBright,
                                      ),
                                      const SizedBox(width: 6),
                                      Text(
                                        widget.appState.isDemoMode
                                            ? 'Demo Mode'
                                            : 'Live API',
                                        style: const TextStyle(
                                          fontSize: 11,
                                          fontWeight: FontWeight.w700,
                                          color: AppColors.goldBright,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                              const SizedBox(width: 10),
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 10,
                                  vertical: 6,
                                ),
                                decoration: BoxDecoration(
                                  color: AppColors.bgDark,
                                  borderRadius: BorderRadius.circular(12),
                                  border: Border.all(color: AppColors.border),
                                ),
                                child: Row(
                                  children: [
                                    Container(
                                      width: 28,
                                      height: 28,
                                      decoration: BoxDecoration(
                                        color: AppColors.gold,
                                        borderRadius: BorderRadius.circular(8),
                                      ),
                                      child: Center(
                                        child: Text(
                                          initial,
                                          style: const TextStyle(
                                            color: AppColors.bgDark,
                                            fontWeight: FontWeight.w900,
                                            fontSize: 12,
                                          ),
                                        ),
                                      ),
                                    ),
                                    if (isDesktop) ...[
                                      const SizedBox(width: 8),
                                      Text(
                                        widget.appState.username,
                                        style: const TextStyle(
                                          fontSize: 12,
                                          fontWeight: FontWeight.w700,
                                        ),
                                      ),
                                    ],
                                  ],
                                ),
                              ),
                              if (!isDesktop)
                                IconButton(
                                  tooltip: 'Sign Out',
                                  onPressed: widget.appState.logout,
                                  icon: const Icon(
                                    Icons.logout,
                                    color: AppColors.danger,
                                    size: 20,
                                  ),
                                ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    Expanded(child: pages[_selectedIndex]),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

class _Sidebar extends StatelessWidget {
  final int selectedIndex;
  final ValueChanged<int> onSelect;
  final VoidCallback onSignOut;

  const _Sidebar({
    required this.selectedIndex,
    required this.onSelect,
    required this.onSignOut,
  });

  @override
  Widget build(BuildContext context) {
    final items = [
      (Icons.dashboard_outlined, 'Overview'),
      (Icons.shield_outlined, 'Clubs'),
      (Icons.emoji_events_outlined, 'Tournaments'),
      (Icons.sports_soccer_outlined, 'Fixtures of the Day'),
    ];

    return Container(
      width: 250,
      decoration: const BoxDecoration(
        color: AppColors.surface,
        border: Border(right: BorderSide(color: AppColors.border)),
      ),
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(22),
            child: Row(
              children: [
                Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(12),
                    gradient: LinearGradient(
                      colors: [
                        AppColors.gold.withOpacity(0.22),
                        AppColors.surface,
                      ],
                    ),
                    border: Border.all(
                      color: AppColors.gold.withOpacity(0.45),
                    ),
                  ),
                  child: const Center(
                    child: Text(
                      'C',
                      style: TextStyle(
                        color: AppColors.gold,
                        fontWeight: FontWeight.w900,
                        fontSize: 18,
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                const Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    GoldGradientText(
                      "CHALLENGER'S",
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1.2,
                      ),
                    ),
                    Text(
                      'DASHBOARD',
                      style: TextStyle(
                        fontSize: 10,
                        color: AppColors.textSecondary,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          Expanded(
            child: ListView.separated(
              padding: const EdgeInsets.symmetric(horizontal: 14),
              itemCount: items.length,
              separatorBuilder: (_, __) => const SizedBox(height: 6),
              itemBuilder: (context, index) {
                final selected = selectedIndex == index;
                return InkWell(
                  borderRadius: BorderRadius.circular(12),
                  onTap: () => onSelect(index),
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 12,
                    ),
                    decoration: BoxDecoration(
                      color: selected
                          ? AppColors.gold.withOpacity(0.12)
                          : Colors.transparent,
                      borderRadius: BorderRadius.circular(12),
                      border: selected
                          ? Border.all(color: AppColors.gold.withOpacity(0.25))
                          : null,
                    ),
                    child: Row(
                      children: [
                        Icon(
                          items[index].$1,
                          size: 18,
                          color: selected
                              ? AppColors.goldBright
                              : AppColors.textSecondary,
                        ),
                        const SizedBox(width: 12),
                        Text(
                          items[index].$2,
                          style: TextStyle(
                            fontSize: 13,
                            fontWeight:
                                selected ? FontWeight.w700 : FontWeight.w500,
                            color: selected
                                ? AppColors.goldBright
                                : AppColors.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: const BoxDecoration(
              border: Border(top: BorderSide(color: AppColors.border)),
            ),
            child: InkWell(
              borderRadius: BorderRadius.circular(12),
              onTap: onSignOut,
              child: const Padding(
                padding: EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                child: Row(
                  children: [
                    Icon(Icons.logout, size: 18, color: AppColors.danger),
                    SizedBox(width: 10),
                    Text(
                      'Sign Out',
                      style: TextStyle(
                        color: AppColors.danger,
                        fontWeight: FontWeight.w600,
                        fontSize: 13,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
