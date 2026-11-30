class Club {
  final int id;
  final String clubName;
  final String location;
  final String gender;
  final String logoUrl;
  final String generations;

  const Club({
    required this.id,
    required this.clubName,
    required this.location,
    required this.gender,
    required this.logoUrl,
    required this.generations,
  });

  List<String> get generationsList => generations
      .split(',')
      .map((e) => e.trim())
      .where((e) => e.isNotEmpty)
      .toList();

  factory Club.fromJson(Map<String, dynamic> json) {
    return Club(
      id: _asInt(json['id']),
      clubName: (json['club_name'] ?? '').toString(),
      location: (json['location'] ?? '').toString(),
      gender: (json['gender'] ?? 'Boys').toString(),
      logoUrl: (json['logo_url'] ?? '').toString(),
      generations: (json['generations'] ?? '2014').toString(),
    );
  }

  Club copyWith({
    int? id,
    String? clubName,
    String? location,
    String? gender,
    String? logoUrl,
    String? generations,
  }) {
    return Club(
      id: id ?? this.id,
      clubName: clubName ?? this.clubName,
      location: location ?? this.location,
      gender: gender ?? this.gender,
      logoUrl: logoUrl ?? this.logoUrl,
      generations: generations ?? this.generations,
    );
  }
}

class Tournament {
  final int id;
  final String name;
  final String division;
  final String birthYear;
  final String formatType;
  final int maxTeams;
  final int currentTeams;
  final String status;
  final String description;

  const Tournament({
    required this.id,
    required this.name,
    required this.division,
    required this.birthYear,
    required this.formatType,
    required this.maxTeams,
    required this.currentTeams,
    required this.status,
    required this.description,
  });

  factory Tournament.fromJson(Map<String, dynamic> json) {
    return Tournament(
      id: _asInt(json['id']),
      name: (json['name'] ?? '').toString(),
      division: (json['division'] ?? 'Boys').toString(),
      birthYear: (json['birth_year'] ?? '2014').toString(),
      formatType: (json['format_type'] ?? 'Group Stage & Knockouts').toString(),
      maxTeams: _asInt(json['max_teams'], fallback: 8),
      currentTeams: _asInt(json['current_teams']),
      status: (json['status'] ?? 'Active').toString(),
      description: (json['description'] ?? '').toString(),
    );
  }

  Tournament copyWith({
    int? id,
    String? name,
    String? division,
    String? birthYear,
    String? formatType,
    int? maxTeams,
    int? currentTeams,
    String? status,
    String? description,
  }) {
    return Tournament(
      id: id ?? this.id,
      name: name ?? this.name,
      division: division ?? this.division,
      birthYear: birthYear ?? this.birthYear,
      formatType: formatType ?? this.formatType,
      maxTeams: maxTeams ?? this.maxTeams,
      currentTeams: currentTeams ?? this.currentTeams,
      status: status ?? this.status,
      description: description ?? this.description,
    );
  }
}

class StandingRow {
  final int id;
  final int tournamentId;
  final String teamName;
  final String logoUrl;
  final String location;
  final int played;
  final int won;
  final int drawn;
  final int lost;
  final int goalsFor;
  final int goalsAgainst;
  final int points;

  const StandingRow({
    this.id = 0,
    this.tournamentId = 0,
    required this.teamName,
    this.logoUrl = '',
    this.location = 'Home Ground',
    this.played = 0,
    this.won = 0,
    this.drawn = 0,
    this.lost = 0,
    this.goalsFor = 0,
    this.goalsAgainst = 0,
    this.points = 0,
  });

  int get goalDifference => goalsFor - goalsAgainst;

  String get goalDifferenceDisplay =>
      goalDifference > 0 ? '+$goalDifference' : '$goalDifference';

  factory StandingRow.fromJson(Map<String, dynamic> json) {
    return StandingRow(
      id: _asInt(json['id']),
      tournamentId: _asInt(json['tournament_id']),
      teamName: (json['team_name'] ?? '').toString(),
      logoUrl: (json['logo_url'] ?? '').toString(),
      location: (json['location'] ?? 'Home Ground').toString(),
      played: _asInt(json['played']),
      won: _asInt(json['won']),
      drawn: _asInt(json['drawn']),
      lost: _asInt(json['lost']),
      goalsFor: _asInt(json['goals_for']),
      goalsAgainst: _asInt(json['goals_against']),
      points: _asInt(json['points']),
    );
  }

  StandingRow copyWith({
    int? id,
    int? tournamentId,
    String? teamName,
    String? logoUrl,
    String? location,
    int? played,
    int? won,
    int? drawn,
    int? lost,
    int? goalsFor,
    int? goalsAgainst,
    int? points,
  }) {
    return StandingRow(
      id: id ?? this.id,
      tournamentId: tournamentId ?? this.tournamentId,
      teamName: teamName ?? this.teamName,
      logoUrl: logoUrl ?? this.logoUrl,
      location: location ?? this.location,
      played: played ?? this.played,
      won: won ?? this.won,
      drawn: drawn ?? this.drawn,
      lost: lost ?? this.lost,
      goalsFor: goalsFor ?? this.goalsFor,
      goalsAgainst: goalsAgainst ?? this.goalsAgainst,
      points: points ?? this.points,
    );
  }
}

class TournamentGroup {
  final int id;
  final int tournamentId;
  final int roundId;
  final String groupName;
  final List<StandingRow> teams;

  const TournamentGroup({
    required this.id,
    required this.tournamentId,
    required this.roundId,
    required this.groupName,
    required this.teams,
  });

  factory TournamentGroup.fromJson(Map<String, dynamic> json) {
    final rawTeams = json['teams'] as List<dynamic>? ?? const [];
    return TournamentGroup(
      id: _asInt(json['id']),
      tournamentId: _asInt(json['tournament_id']),
      roundId: _asInt(json['round_id']),
      groupName: (json['group_name'] ?? '').toString(),
      teams: rawTeams
          .map((e) => StandingRow.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}

class TournamentRound {
  final int id;
  final int tournamentId;
  final String roundName;
  final int groupCount;
  final List<TournamentGroup> groups;

  const TournamentRound({
    required this.id,
    required this.tournamentId,
    required this.roundName,
    required this.groupCount,
    required this.groups,
  });

  factory TournamentRound.fromJson(Map<String, dynamic> json) {
    final rawGroups = json['groups'] as List<dynamic>? ?? const [];
    return TournamentRound(
      id: _asInt(json['id']),
      tournamentId: _asInt(json['tournament_id']),
      roundName: (json['round_name'] ?? '').toString(),
      groupCount: _asInt(json['group_count']),
      groups: rawGroups
          .map((e) => TournamentGroup.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}

class MatchFixture {
  final int id;
  final int tournamentId;
  final String tournamentName;
  final String homeTeam;
  final String awayTeam;
  final int homeScore;
  final int awayScore;
  final String matchDate;
  final String stage;
  final String location;
  final String matchStatus;
  final String homeLogo;
  final String awayLogo;

  const MatchFixture({
    required this.id,
    required this.tournamentId,
    this.tournamentName = '',
    required this.homeTeam,
    required this.awayTeam,
    this.homeScore = 0,
    this.awayScore = 0,
    required this.matchDate,
    this.stage = '',
    this.location = '',
    this.matchStatus = 'Scheduled',
    this.homeLogo = '',
    this.awayLogo = '',
  });

  factory MatchFixture.fromJson(Map<String, dynamic> json) {
    return MatchFixture(
      id: _asInt(json['id']),
      tournamentId: _asInt(json['tournament_id']),
      tournamentName: (json['tournament_name'] ?? '').toString(),
      homeTeam: (json['home_team'] ?? '').toString(),
      awayTeam: (json['away_team'] ?? '').toString(),
      homeScore: _asInt(json['home_score']),
      awayScore: _asInt(json['away_score']),
      matchDate: (json['match_date'] ?? '').toString(),
      stage: (json['stage'] ?? '').toString(),
      location: (json['location'] ?? '').toString(),
      matchStatus: (json['match_status'] ?? 'Scheduled').toString(),
      homeLogo: (json['home_logo'] ?? '').toString(),
      awayLogo: (json['away_logo'] ?? '').toString(),
    );
  }

  MatchFixture copyWith({
    int? id,
    int? tournamentId,
    String? tournamentName,
    String? homeTeam,
    String? awayTeam,
    int? homeScore,
    int? awayScore,
    String? matchDate,
    String? stage,
    String? location,
    String? matchStatus,
    String? homeLogo,
    String? awayLogo,
  }) {
    return MatchFixture(
      id: id ?? this.id,
      tournamentId: tournamentId ?? this.tournamentId,
      tournamentName: tournamentName ?? this.tournamentName,
      homeTeam: homeTeam ?? this.homeTeam,
      awayTeam: awayTeam ?? this.awayTeam,
      homeScore: homeScore ?? this.homeScore,
      awayScore: awayScore ?? this.awayScore,
      matchDate: matchDate ?? this.matchDate,
      stage: stage ?? this.stage,
      location: location ?? this.location,
      matchStatus: matchStatus ?? this.matchStatus,
      homeLogo: homeLogo ?? this.homeLogo,
      awayLogo: awayLogo ?? this.awayLogo,
    );
  }
}

class DashboardSummary {
  final int clubsCount;
  final int tournamentsCount;
  final int fixturesTodayCount;
  final String serverDate;

  const DashboardSummary({
    required this.clubsCount,
    required this.tournamentsCount,
    required this.fixturesTodayCount,
    required this.serverDate,
  });

  factory DashboardSummary.fromJson(Map<String, dynamic> json) {
    return DashboardSummary(
      clubsCount: _asInt(json['clubs_count']),
      tournamentsCount: _asInt(json['tournaments_count']),
      fixturesTodayCount: _asInt(json['fixtures_today_count']),
      serverDate: (json['server_date'] ?? '').toString(),
    );
  }
}

class ClubProfileData {
  final Club club;
  final List<String> allowedGenerations;
  final String selectedGeneration;
  final String selectedDivision;
  final List<StandingRow> standings;
  final List<MatchFixture> matches;

  const ClubProfileData({
    required this.club,
    required this.allowedGenerations,
    required this.selectedGeneration,
    required this.selectedDivision,
    required this.standings,
    required this.matches,
  });

  factory ClubProfileData.fromJson(Map<String, dynamic> json) {
    return ClubProfileData(
      club: Club.fromJson(json['club'] as Map<String, dynamic>),
      allowedGenerations: (json['allowed_generations'] as List<dynamic>? ?? [])
          .map((e) => e.toString())
          .toList(),
      selectedGeneration: (json['selected_generation'] ?? '2014').toString(),
      selectedDivision: (json['selected_division'] ?? 'Boys').toString(),
      standings: (json['standings'] as List<dynamic>? ?? [])
          .map((e) => StandingRow.fromJson(e as Map<String, dynamic>))
          .toList(),
      matches: (json['matches'] as List<dynamic>? ?? [])
          .map((e) => MatchFixture.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}

class TournamentDetailsData {
  final Tournament tournament;
  final List<TournamentRound> rounds;
  final List<MatchFixture> matches;
  final List<Club> availableClubs;

  const TournamentDetailsData({
    required this.tournament,
    required this.rounds,
    required this.matches,
    required this.availableClubs,
  });

  factory TournamentDetailsData.fromJson(Map<String, dynamic> json) {
    return TournamentDetailsData(
      tournament:
          Tournament.fromJson(json['tournament'] as Map<String, dynamic>),
      rounds: (json['rounds'] as List<dynamic>? ?? [])
          .map((e) => TournamentRound.fromJson(e as Map<String, dynamic>))
          .toList(),
      matches: (json['matches'] as List<dynamic>? ?? [])
          .map((e) => MatchFixture.fromJson(e as Map<String, dynamic>))
          .toList(),
      availableClubs: (json['available_clubs'] as List<dynamic>? ?? [])
          .map((e) => Club.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}

int _asInt(dynamic value, {int fallback = 0}) {
  if (value is int) return value;
  if (value is num) return value.toInt();
  return int.tryParse(value?.toString() ?? '') ?? fallback;
}
