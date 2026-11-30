import 'package:flutter/material.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';

class GoldGradientText extends StatelessWidget {
  final String text;
  final TextStyle style;

  const GoldGradientText(
    this.text, {
    super.key,
    required this.style,
  });

  @override
  Widget build(BuildContext context) {
    return ShaderMask(
      shaderCallback: (bounds) => const LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [
          AppColors.goldLight,
          AppColors.goldMetallic,
          AppColors.goldDark,
        ],
      ).createShader(bounds),
      child: Text(
        text,
        style: style.copyWith(color: Colors.white),
      ),
    );
  }
}

class GoldGlowCard extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry padding;
  final VoidCallback? onTap;
  final Color? borderColor;

  const GoldGlowCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(20),
    this.onTap,
    this.borderColor,
  });

  @override
  Widget build(BuildContext context) {
    final container = Container(
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: borderColor ?? AppColors.border,
        ),
        boxShadow: [
          BoxShadow(
            color: AppColors.goldMetallic.withOpacity(0.08),
            blurRadius: 20,
            spreadRadius: 0,
          ),
        ],
      ),
      padding: padding,
      child: child,
    );

    if (onTap != null) {
      return Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: onTap,
          child: container,
        ),
      );
    }
    return container;
  }
}

class ClubLogoAvatar extends StatelessWidget {
  final String clubName;
  final String resolvedLogoUrl;
  final double size;

  const ClubLogoAvatar({
    super.key,
    required this.clubName,
    required this.resolvedLogoUrl,
    this.size = 40,
  });

  @override
  Widget build(BuildContext context) {
    final initials = clubName.trim().isEmpty
        ? '?'
        : clubName
            .trim()
            .split(RegExp(r'\s+'))
            .take(2)
            .map((w) => w[0].toUpperCase())
            .join();

    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: AppColors.bgDark,
        borderRadius: BorderRadius.circular(size * 0.25),
        border: Border.all(color: AppColors.gold.withOpacity(0.35)),
      ),
      clipBehavior: Clip.antiAlias,
      child: resolvedLogoUrl.isNotEmpty
          ? Image.network(
              resolvedLogoUrl,
              fit: BoxFit.cover,
              errorBuilder: (_, __, ___) => _InitialsFallback(
                initials: initials,
                size: size,
              ),
            )
          : _InitialsFallback(initials: initials, size: size),
    );
  }
}

class _InitialsFallback extends StatelessWidget {
  final String initials;
  final double size;

  const _InitialsFallback({required this.initials, required this.size});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Text(
        initials,
        style: TextStyle(
          color: AppColors.goldBright,
          fontWeight: FontWeight.w800,
          fontSize: size * 0.34,
        ),
      ),
    );
  }
}

class StatusBadge extends StatelessWidget {
  final String status;

  const StatusBadge({super.key, required this.status});

  @override
  Widget build(BuildContext context) {
    Color bg;
    Color fg;
    Color border;
    switch (status.toLowerCase()) {
      case 'live':
        bg = const Color(0xFF450A0A);
        fg = AppColors.danger;
        border = AppColors.danger.withOpacity(0.4);
        break;
      case 'finished':
        bg = const Color(0xFF052E16);
        fg = AppColors.success;
        border = AppColors.success.withOpacity(0.4);
        break;
      case 'active':
        bg = AppColors.gold.withOpacity(0.14);
        fg = AppColors.goldBright;
        border = AppColors.gold.withOpacity(0.35);
        break;
      default:
        bg = AppColors.border;
        fg = AppColors.textSecondary;
        border = AppColors.borderLight;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: border),
      ),
      child: Text(
        status.toUpperCase(),
        style: TextStyle(
          color: fg,
          fontSize: 10,
          fontWeight: FontWeight.w800,
          letterSpacing: 0.5,
        ),
      ),
    );
  }
}

Future<void> showConnectionSettingsDialog(
  BuildContext context,
  AppState appState,
) async {
  bool demoMode = appState.isDemoMode;
  final urlCtrl = TextEditingController(text: appState.apiBaseUrl);

  await showDialog<void>(
    context: context,
    builder: (ctx) => StatefulBuilder(
      builder: (ctx, setState) => AlertDialog(
        title: const Text(
          'CONNECTION SETTINGS',
          style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
        ),
        content: SizedBox(
          width: 380,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                activeColor: AppColors.gold,
                title: const Text(
                  'Offline Demo Mode',
                  style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
                ),
                subtitle: const Text(
                  'Use local sample data without XAMPP/MySQL',
                  style: TextStyle(fontSize: 12, color: AppColors.textSecondary),
                ),
                value: demoMode,
                onChanged: (v) => setState(() => demoMode = v),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: urlCtrl,
                enabled: !demoMode,
                decoration: const InputDecoration(
                  labelText: 'PHP API URL (api.php)',
                  hintText: 'https://challengers-arena.rf.gd/api.php',
                ),
              ),
              const SizedBox(height: 8),
              const Text(
                'Tip: Use 10.0.2.2 instead of localhost on Android Emulator.',
                style: TextStyle(fontSize: 11, color: AppColors.textMuted),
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
              await appState.setConnectionMode(
                demoMode: demoMode,
                apiBaseUrl: urlCtrl.text,
              );
              if (ctx.mounted) Navigator.pop(ctx);
            },
            child: const Text('SAVE'),
          ),
        ],
      ),
    ),
  );
}
