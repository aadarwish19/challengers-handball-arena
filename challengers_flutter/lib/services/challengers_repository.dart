import 'dart:convert';
import 'dart:typed_data';
import 'package:http/http.dart' as http;
import 'package:intl/intl.dart';
import '../models/models.dart';

class RepositoryException implements Exception {
  final String message;
  const RepositoryException(this.message);

  @override
  String toString() => message;
}

abstract class ChallengersRepository {
  String resolveImageUrl(String relativeOrFullUrl);

  Future<DashboardSummary> getDashboardSummary();

  Future<List<Club>> getClubs();
  Future<void> addClub({
    required String clubName,
    required String location,
    required String gender,
    required List<String> generations,
    Uint8List? logoBytes,
    String? logoExtension,
  });
  Future<void> editClub({
    required int id,
    required String clubName,
    required String location,
    required String gender,
    required List<String> generations,
  });
  Future<void> deleteClub(int id);
  Future<ClubProfileData> getClubProfile({
    required int clubId,
    String? generation,
    String? division,
  });

  Future<List<Tournament>> getTournaments({
    required String division,
    String search = '',
  });
  Future<void> addTournament({
    required String name,
    required String division,
    required String birthYear,
    required String formatType,
    required int maxTeams,
    required String description,
  });
  Future<void> editTournament({
    required int id,
    required String name,
    required String division,
    required String birthYear,
    required String formatType,
    required int maxTeams,
    required String status,
    required String description,
  });
  Future<void> deleteTournament(int id);

  Future<TournamentDetailsData> getTournamentDetails(int tournamentId);
  Future<void> createRoundWithGroups({
    required int tournamentId,
    required String roundName,
    required int groupCount,
  });
  Future<void> editRound({required int roundId, required String roundName});
  Future<void> deleteRound(int roundId);
  Future<void> editGroup({required int groupId, required String groupName});
  Future<void> deleteGroup(int groupId);
  Future<void> addTeamToGroup({
    required int tournamentId,
    required int groupId,
    required String teamName,
  });
  Future<int> generateRoundFixtures({
    required int tournamentId,
    required int roundId,
  });
  Future<void> resyncStandings(int tournamentId);

  Future<void> addMatch({
    required int tournamentId,
    required String homeTeam,
    required String awayTeam,
    required String matchDate,
    required String stage,
    required String location,
  });
  Future<void> editMatch({
    required int matchId,
    required String homeTeam,
    required String awayTeam,
    required String matchDate,
    required String stage,
    required String location,
  });
  Future<void> deleteMatch(int matchId);
  Future<void> updateMatchScore({
    required int matchId,
    required int homeScore,
    required int awayScore,
    required String matchStatus,
  });

  Future<List<MatchFixture>> getFixturesToday();
}

class ApiChallengersRepository implements ChallengersRepository {
  final String apiBaseUrl;
  final http.Client _client;

  ApiChallengersRepository({
    required this.apiBaseUrl,
    http.Client? client,
  }) : _client = client ?? http.Client();

  String get _cleanBaseUrl => apiBaseUrl.trim();

  @override
  String resolveImageUrl(String relativeOrFullUrl) {
    if (relativeOrFullUrl.isEmpty) return '';
    if (relativeOrFullUrl.startsWith('http://') ||
        relativeOrFullUrl.startsWith('https://')) {
      return relativeOrFullUrl;
    }
    final uri = Uri.tryParse(_cleanBaseUrl);
    if (uri == null) return relativeOrFullUrl;
    final segments = List<String>.from(uri.pathSegments);
    if (segments.isNotEmpty) {
      segments.removeLast();
    }
    final baseFolder = uri.replace(pathSegments: segments, query: null).toString();
    final normalizedBase = baseFolder.endsWith('/') ? baseFolder : '$baseFolder/';
    return '$normalizedBase$relativeOrFullUrl';
  }

  Uri _buildUri(String action, [Map<String, String>? query]) {
    final uri = Uri.parse(_cleanBaseUrl);
    final merged = <String, String>{
      ...uri.queryParameters,
      'action': action,
      if (query != null) ...query,
    };
    return uri.replace(queryParameters: merged);
  }

  Future<Map<String, dynamic>> _get(
    String action, [
    Map<String, String>? query,
  ]) async {
    final response = await _client
        .get(_buildUri(action, query))
        .timeout(const Duration(seconds: 10));
    return _decode(response);
  }

  Future<Map<String, dynamic>> _post(
    String action,
    Map<String, dynamic> body,
  ) async {
    final response = await _client
        .post(
          _buildUri(action),
          headers: {'Content-Type': 'application/json'},
          body: jsonEncode(body),
        )
        .timeout(const Duration(seconds: 10));
    return _decode(response);
  }

  Map<String, dynamic> _decode(http.Response response) {
    Map<String, dynamic> data;
    try {
      data = jsonDecode(response.body) as Map<String, dynamic>;
    } catch (_) {
      throw RepositoryException(
        'Invalid server response (${response.statusCode}). Check API URL.',
      );
    }
    if (response.statusCode >= 400 || data['success'] == false) {
      throw RepositoryException(
        (data['error'] ?? 'Request failed (${response.statusCode})').toString(),
      );
    }
    return data;
  }

  @override
  Future<DashboardSummary> getDashboardSummary() async {
    final data = await _get('dashboard');
    return DashboardSummary.fromJson(data);
  }

  @override
  Future<List<Club>> getClubs() async {
    final data = await _get('clubs');
    final list = data['clubs'] as List<dynamic>? ?? const [];
    return list.map((e) => Club.fromJson(e as Map<String, dynamic>)).toList();
  }

  @override
  Future<void> addClub({
    required String clubName,
    required String location,
    required String gender,
    required List<String> generations,
    Uint8List? logoBytes,
    String? logoExtension,
  }) async {
    await _post('add_club', {
      'club_name': clubName,
      'location': location,
      'gender': gender,
      'generations': generations,
      if (logoBytes != null) 'logo_base64': base64Encode(logoBytes),
      if (logoExtension != null) 'logo_ext': logoExtension,
    });
  }

  @override
  Future<void> editClub({
    required int id,
    required String clubName,
    required String location,
    required String gender,
    required List<String> generations,
  }) async {
    await _post('edit_club', {
      'id': id,
      'club_name': clubName,
      'location': location,
      'gender': gender,
      'generations': generations,
    });
  }

  @override
  Future<void> deleteClub(int id) async {
    await _get('delete_club', {'id': '$id'});
  }

  @override
  Future<ClubProfileData> getClubProfile({
    required int clubId,
    String? generation,
    String? division,
  }) async {
    final data = await _get('club_profile', {
      'id': '$clubId',
      if (generation != null) 'generation': generation,
      if (division != null) 'division': division,
    });
    return ClubProfileData.fromJson(data);
  }

  @override
  Future<List<Tournament>> getTournaments({
    required String division,
    String search = '',
  }) async {
    final data = await _get('tournaments', {
      'division': division,
      if (search.isNotEmpty) 'search': search,
    });
    final list = data['tournaments'] as List<dynamic>? ?? const [];
    return list
        .map((e) => Tournament.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  @override
  Future<void> addTournament({
    required String name,
    required String division,
    required String birthYear,
    required String formatType,
    required int maxTeams,
    required String description,
  }) async {
    await _post('add_tournament', {
      'name': name,
      'division': division,
      'birth_year': birthYear,
      'format_type': formatType,
      'max_teams': maxTeams,
      'description': description,
    });
  }

  @override
  Future<void> editTournament({
    required int id,
    required String name,
    required String division,
    required String birthYear,
    required String formatType,
    required int maxTeams,
    required String status,
    required String description,
  }) async {
    await _post('edit_tournament', {
      'id': id,
      'name': name,
      'division': division,
      'birth_year': birthYear,
      'format_type': formatType,
      'max_teams': maxTeams,
      'status': status,
      'description': description,
    });
  }

  @override
  Future<void> deleteTournament(int id) async {
    await _get('delete_tournament', {'id': '$id'});
  }

  @override
  Future<TournamentDetailsData> getTournamentDetails(int tournamentId) async {
    final data = await _get('tournament_details', {'id': '$tournamentId'});
    return TournamentDetailsData.fromJson(data);
  }

  @override
  Future<void> createRoundWithGroups({
    required int tournamentId,
    required String roundName,
    required int groupCount,
  }) async {
    await _post('create_round_groups', {
      'tournament_id': tournamentId,
      'round_name': roundName,
      'group_count': groupCount,
    });
  }

  @override
  Future<void> editRound({
    required int roundId,
    required String roundName,
  }) async {
    await _post('edit_round', {
      'round_id': roundId,
      'round_name': roundName,
    });
  }

  @override
  Future<void> deleteRound(int roundId) async {
    await _get('delete_round', {'round_id': '$roundId'});
  }

  @override
  Future<void> editGroup({
    required int groupId,
    required String groupName,
  }) async {
    await _post('edit_group', {
      'group_id': groupId,
      'group_name': groupName,
    });
  }

  @override
  Future<void> deleteGroup(int groupId) async {
    await _get('delete_group', {'group_id': '$groupId'});
  }

  @override
  Future<void> addTeamToGroup({
    required int tournamentId,
    required int groupId,
    required String teamName,
  }) async {
    await _post('add_team_to_group', {
      'tournament_id': tournamentId,
      'group_id': groupId,
      'team_name': teamName,
    });
  }

  @override
  Future<int> generateRoundFixtures({
    required int tournamentId,
    required int roundId,
  }) async {
    final data = await _post('generate_round_fixtures', {
      'tournament_id': tournamentId,
      'round_id': roundId,
    });
    return (data['created'] as num?)?.toInt() ?? 0;
  }

  @override
  Future<void> resyncStandings(int tournamentId) async {
    await _get('resync_standings', {'tournament_id': '$tournamentId'});
  }

  @override
  Future<void> addMatch({
    required int tournamentId,
    required String homeTeam,
    required String awayTeam,
    required String matchDate,
    required String stage,
    required String location,
  }) async {
    await _post('add_match', {
      'tournament_id': tournamentId,
      'home_team': homeTeam,
      'away_team': awayTeam,
      'match_date': matchDate,
      'stage': stage,
      'location': location,
    });
  }

  @override
  Future<void> editMatch({
    required int matchId,
    required String homeTeam,
    required String awayTeam,
    required String matchDate,
    required String stage,
    required String location,
  }) async {
    await _post('edit_match', {
      'match_id': matchId,
      'home_team': homeTeam,
      'away_team': awayTeam,
      'match_date': matchDate,
      'stage': stage,
      'location': location,
    });
  }

  @override
  Future<void> deleteMatch(int matchId) async {
    await _get('delete_match', {'match_id': '$matchId'});
  }

  @override
  Future<void> updateMatchScore({
    required int matchId,
    required int homeScore,
    required int awayScore,
    required String matchStatus,
  }) async {
    await _post('update_score', {
      'match_id': matchId,
      'home_score': homeScore,
      'away_score': awayScore,
      'match_status': matchStatus,
    });
  }

  @override
  Future<List<MatchFixture>> getFixturesToday() async {
    final data = await _get('fixtures_today');
    final list = data['fixtures'] as List<dynamic>? ?? const [];
    return list
        .map((e) => MatchFixture.fromJson(e as Map<String, dynamic>))
        .toList();
  }
}

class DemoChallengersRepository implements ChallengersRepository {
  int _nextId = 100;

  final List<Club> _clubs = [
    const Club(
      id: 1,
      clubName: 'Al Ahly Academy',
      location: 'Nasr City Arena',
      gender: 'Boys & Girls',
      logoUrl: '',
      generations: '1st team, 2008, 2010, 2012, 2014',
    ),
    const Club(
      id: 2,
      clubName: 'Zamalek Youth',
      location: 'Mit Okba Pitch',
      gender: 'Boys',
      logoUrl: '',
      generations: '2008, 2010, 2012, 2014',
    ),
    const Club(
      id: 3,
      clubName: 'Pyramids Rising',
      location: '30 June Stadium',
      gender: 'Boys & Girls',
      logoUrl: '',
      generations: '1st team, 2010, 2012, 2014',
    ),
    const Club(
      id: 4,
      clubName: 'Wadi Degla SC',
      location: 'Maadi Complex',
      gender: 'Boys & Girls',
      logoUrl: '',
      generations: '2010, 2012, 2014',
    ),
    const Club(
      id: 5,
      clubName: 'ZED FC',
      location: 'Sheikh Zayed Sports Complex',
      gender: 'Boys',
      logoUrl: '',
      generations: '2008, 2012, 2014',
    ),
  ];

  final List<Tournament> _tournaments = [
    const Tournament(
      id: 1,
      name: "Challenger's Winter Cup 2014",
      division: 'Boys',
      birthYear: '2014',
      formatType: 'Group Stage & Knockouts',
      maxTeams: 8,
      currentTeams: 4,
      status: 'Active',
      description: '2 Groups of 4 teams each, top 2 advance to knockouts.',
    ),
    const Tournament(
      id: 2,
      name: "Challenger's Elite Girls U16",
      division: 'Girls',
      birthYear: '2010',
      formatType: 'Group A & Group B',
      maxTeams: 8,
      currentTeams: 3,
      status: 'Active',
      description: 'Home and away group matches followed by grand final.',
    ),
  ];

  final List<TournamentRound> _rounds = [
    const TournamentRound(
      id: 1,
      tournamentId: 1,
      roundName: 'Primary Round',
      groupCount: 2,
      groups: [],
    ),
  ];

  final List<_DemoGroup> _groups = [
    _DemoGroup(id: 1, tournamentId: 1, roundId: 1, groupName: 'Group A'),
    _DemoGroup(id: 2, tournamentId: 1, roundId: 1, groupName: 'Group B'),
  ];

  final List<_DemoGroupTeam> _groupTeams = [
    _DemoGroupTeam(groupId: 1, roundId: 1, teamName: 'Al Ahly Academy'),
    _DemoGroupTeam(groupId: 1, roundId: 1, teamName: 'Zamalek Youth'),
    _DemoGroupTeam(groupId: 1, roundId: 1, teamName: 'Pyramids Rising'),
    _DemoGroupTeam(groupId: 2, roundId: 1, teamName: 'Wadi Degla SC'),
    _DemoGroupTeam(groupId: 2, roundId: 1, teamName: 'ZED FC'),
  ];

  final List<StandingRow> _standings = [
    const StandingRow(
      id: 1,
      tournamentId: 1,
      teamName: 'Al Ahly Academy',
      played: 1,
      won: 1,
      drawn: 0,
      lost: 0,
      goalsFor: 3,
      goalsAgainst: 1,
      points: 3,
    ),
    const StandingRow(
      id: 2,
      tournamentId: 1,
      teamName: 'Zamalek Youth',
      played: 1,
      won: 0,
      drawn: 0,
      lost: 1,
      goalsFor: 1,
      goalsAgainst: 3,
      points: 1,
    ),
    const StandingRow(
      id: 3,
      tournamentId: 1,
      teamName: 'Pyramids Rising',
    ),
    const StandingRow(
      id: 4,
      tournamentId: 1,
      teamName: 'Wadi Degla SC',
    ),
    const StandingRow(
      id: 5,
      tournamentId: 1,
      teamName: 'ZED FC',
    ),
  ];

  late final List<MatchFixture> _matches = _seedMatches();

  List<MatchFixture> _seedMatches() {
    final today = DateFormat('yyyy-MM-dd').format(DateTime.now());
    final yesterday = DateFormat('yyyy-MM-dd')
        .format(DateTime.now().subtract(const Duration(days: 1)));
    return [
      MatchFixture(
        id: 1,
        tournamentId: 1,
        tournamentName: "Challenger's Winter Cup 2014",
        homeTeam: 'Al Ahly Academy',
        awayTeam: 'Zamalek Youth',
        homeScore: 3,
        awayScore: 1,
        matchDate: '$yesterday 16:00:00',
        stage: 'Primary Round - Group A (Leg 1)',
        location: 'Nasr City Arena',
        matchStatus: 'Finished',
      ),
      MatchFixture(
        id: 2,
        tournamentId: 1,
        tournamentName: "Challenger's Winter Cup 2014",
        homeTeam: 'Pyramids Rising',
        awayTeam: 'Al Ahly Academy',
        homeScore: 1,
        awayScore: 1,
        matchDate: '$today 17:30:00',
        stage: 'Primary Round - Group A (Leg 1)',
        location: '30 June Stadium',
        matchStatus: 'Live',
      ),
      MatchFixture(
        id: 3,
        tournamentId: 1,
        tournamentName: "Challenger's Winter Cup 2014",
        homeTeam: 'Wadi Degla SC',
        awayTeam: 'ZED FC',
        homeScore: 0,
        awayScore: 0,
        matchDate: '$today 19:00:00',
        stage: 'Primary Round - Group B (Leg 1)',
        location: 'Maadi Complex',
        matchStatus: 'Scheduled',
      ),
    ];
  }

  @override
  String resolveImageUrl(String relativeOrFullUrl) => relativeOrFullUrl;

  @override
  Future<DashboardSummary> getDashboardSummary() async {
    final today = DateFormat('yyyy-MM-dd').format(DateTime.now());
    final todayCount =
        _matches.where((m) => m.matchDate.startsWith(today)).length;
    return DashboardSummary(
      clubsCount: _clubs.length,
      tournamentsCount: _tournaments.length,
      fixturesTodayCount: todayCount,
      serverDate: DateFormat('EEEE, MMMM d, yyyy').format(DateTime.now()),
    );
  }

  @override
  Future<List<Club>> getClubs() async {
    final copy = List<Club>.from(_clubs)
      ..sort((a, b) => a.clubName.compareTo(b.clubName));
    return copy;
  }

  @override
  Future<void> addClub({
    required String clubName,
    required String location,
    required String gender,
    required List<String> generations,
    Uint8List? logoBytes,
    String? logoExtension,
  }) async {
    if (clubName.trim().isEmpty) {
      throw const RepositoryException('Club name cannot be empty.');
    }
    final exists = _clubs.any(
      (c) => c.clubName.toLowerCase() == clubName.trim().toLowerCase(),
    );
    if (exists) {
      throw const RepositoryException('A club with this name already exists!');
    }
    _clubs.add(
      Club(
        id: _nextId++,
        clubName: clubName.trim(),
        location: location.trim(),
        gender: gender,
        logoUrl: '',
        generations:
            generations.isEmpty ? '2014' : generations.join(', '),
      ),
    );
  }

  @override
  Future<void> editClub({
    required int id,
    required String clubName,
    required String location,
    required String gender,
    required List<String> generations,
  }) async {
    final idx = _clubs.indexWhere((c) => c.id == id);
    if (idx != -1) {
      _clubs[idx] = _clubs[idx].copyWith(
        clubName: clubName.trim(),
        location: location.trim(),
        gender: gender,
        generations: generations.isEmpty ? '2014' : generations.join(', '),
      );
    }
  }

  @override
  Future<void> deleteClub(int id) async {
    _clubs.removeWhere((c) => c.id == id);
  }

  @override
  Future<ClubProfileData> getClubProfile({
    required int clubId,
    String? generation,
    String? division,
  }) async {
    final club = _clubs.firstWhere(
      (c) => c.id == clubId,
      orElse: () => throw const RepositoryException('Club not found.'),
    );
    final allowed =
        club.generationsList.isEmpty ? ['2014'] : club.generationsList;
    final selectedGen =
        (generation != null && allowed.contains(generation))
            ? generation
            : allowed.first;
    final selectedDiv =
        (division == 'Boys' || division == 'Girls') ? division! : 'Boys';

    final matchingTournamentIds = _tournaments
        .where(
          (t) =>
              t.birthYear.toLowerCase() == selectedGen.toLowerCase() &&
              (t.division == selectedDiv || t.division == 'Boys & Girls'),
        )
        .map((t) => t.id)
        .toSet();

    final clubMatches = _matches
        .where(
          (m) =>
              matchingTournamentIds.contains(m.tournamentId) &&
              (m.homeTeam == club.clubName || m.awayTeam == club.clubName),
        )
        .toList()
      ..sort((a, b) => b.matchDate.compareTo(a.matchDate));

    final groupTeams = <String>{club.clubName};
    for (final m in clubMatches) {
      groupTeams.add(m.homeTeam);
      groupTeams.add(m.awayTeam);
    }

    final filteredStandings = _standings
        .where(
          (s) =>
              matchingTournamentIds.contains(s.tournamentId) &&
              groupTeams.contains(s.teamName),
        )
        .toList()
      ..sort((a, b) {
        final p = b.points.compareTo(a.points);
        if (p != 0) return p;
        return b.goalDifference.compareTo(a.goalDifference);
      });

    return ClubProfileData(
      club: club,
      allowedGenerations: allowed,
      selectedGeneration: selectedGen,
      selectedDivision: selectedDiv,
      standings: filteredStandings,
      matches: clubMatches,
    );
  }

  @override
  Future<List<Tournament>> getTournaments({
    required String division,
    String search = '',
  }) async {
    final q = search.trim().toLowerCase();
    return _tournaments.where((t) {
      if (t.division != division) return false;
      if (q.isEmpty) return true;
      return t.name.toLowerCase().contains(q) ||
          t.birthYear.toLowerCase().contains(q) ||
          t.formatType.toLowerCase().contains(q);
    }).toList()
      ..sort((a, b) => b.id.compareTo(a.id));
  }

  @override
  Future<void> addTournament({
    required String name,
    required String division,
    required String birthYear,
    required String formatType,
    required int maxTeams,
    required String description,
  }) async {
    _tournaments.add(
      Tournament(
        id: _nextId++,
        name: name.trim(),
        division: division,
        birthYear: birthYear,
        formatType: formatType,
        maxTeams: maxTeams,
        currentTeams: 0,
        status: 'Active',
        description: description.trim(),
      ),
    );
  }

  @override
  Future<void> editTournament({
    required int id,
    required String name,
    required String division,
    required String birthYear,
    required String formatType,
    required int maxTeams,
    required String status,
    required String description,
  }) async {
    final idx = _tournaments.indexWhere((t) => t.id == id);
    if (idx != -1) {
      _tournaments[idx] = _tournaments[idx].copyWith(
        name: name.trim(),
        division: division,
        birthYear: birthYear,
        formatType: formatType,
        maxTeams: maxTeams,
        status: status,
        description: description.trim(),
      );
    }
  }

  @override
  Future<void> deleteTournament(int id) async {
    _tournaments.removeWhere((t) => t.id == id);
  }

  @override
  Future<TournamentDetailsData> getTournamentDetails(int tournamentId) async {
    final t = _tournaments.firstWhere(
      (el) => el.id == tournamentId,
      orElse: () => throw const RepositoryException('Tournament not found.'),
    );

    final rounds = _rounds
        .where((r) => r.tournamentId == tournamentId)
        .map((r) {
      final groups = _groups.where((g) => g.roundId == r.id).map((g) {
        final teamNames = _groupTeams
            .where((gt) => gt.groupId == g.id)
            .map((gt) => gt.teamName)
            .toList();

        final rows = teamNames.map((name) {
          final existing = _standings.where(
            (s) => s.tournamentId == tournamentId && s.teamName == name,
          );
          final matchingClubs = _clubs.where((c) => c.clubName == name);
          final club = matchingClubs.isEmpty ? null : matchingClubs.first;
          if (existing.isNotEmpty) {
            return existing.first.copyWith(
              logoUrl: club?.logoUrl ?? '',
              location: club?.location ?? 'Home Ground',
            );
          }
          return StandingRow(
            tournamentId: tournamentId,
            teamName: name,
            logoUrl: club?.logoUrl ?? '',
            location: club?.location ?? 'Home Ground',
          );
        }).toList()
          ..sort((a, b) {
            final p = b.points.compareTo(a.points);
            if (p != 0) return p;
            final gd = b.goalDifference.compareTo(a.goalDifference);
            if (gd != 0) return gd;
            return b.won.compareTo(a.won);
          });

        return TournamentGroup(
          id: g.id,
          tournamentId: g.tournamentId,
          roundId: g.roundId,
          groupName: g.groupName,
          teams: rows,
        );
      }).toList();

      return TournamentRound(
        id: r.id,
        tournamentId: r.tournamentId,
        roundName: r.roundName,
        groupCount: r.groupCount,
        groups: groups,
      );
    }).toList();

    final matches = _matches
        .where((m) => m.tournamentId == tournamentId)
        .toList()
      ..sort((a, b) => a.matchDate.compareTo(b.matchDate));

    final genLower = t.birthYear.toLowerCase();
    final availableClubs = _clubs.where((c) {
      final hasGen = c.generations.toLowerCase().contains(genLower);
      final hasDiv =
          c.gender.contains(t.division) || c.gender == 'Boys & Girls';
      return hasGen && hasDiv;
    }).toList();

    return TournamentDetailsData(
      tournament: t,
      rounds: rounds,
      matches: matches,
      availableClubs: availableClubs,
    );
  }

  @override
  Future<void> createRoundWithGroups({
    required int tournamentId,
    required String roundName,
    required int groupCount,
  }) async {
    final roundId = _nextId++;
    _rounds.add(
      TournamentRound(
        id: roundId,
        tournamentId: tournamentId,
        roundName: roundName.trim(),
        groupCount: groupCount,
        groups: const [],
      ),
    );
    for (int i = 1; i <= groupCount; i++) {
      final label = groupCount <= 26
          ? 'Group ${String.fromCharCode(64 + i)}'
          : 'Group $i';
      _groups.add(
        _DemoGroup(
          id: _nextId++,
          tournamentId: tournamentId,
          roundId: roundId,
          groupName: label,
        ),
      );
    }
  }

  @override
  Future<void> editRound({
    required int roundId,
    required String roundName,
  }) async {
    final idx = _rounds.indexWhere((r) => r.id == roundId);
    if (idx != -1) {
      final old = _rounds[idx];
      _rounds[idx] = TournamentRound(
        id: old.id,
        tournamentId: old.tournamentId,
        roundName: roundName.trim(),
        groupCount: old.groupCount,
        groups: old.groups,
      );
    }
  }

  @override
  Future<void> deleteRound(int roundId) async {
    final groupIds =
        _groups.where((g) => g.roundId == roundId).map((g) => g.id).toSet();
    _groupTeams.removeWhere((gt) => groupIds.contains(gt.groupId));
    _groups.removeWhere((g) => g.roundId == roundId);
    _rounds.removeWhere((r) => r.id == roundId);
  }

  @override
  Future<void> editGroup({
    required int groupId,
    required String groupName,
  }) async {
    final idx = _groups.indexWhere((g) => g.id == groupId);
    if (idx != -1) {
      _groups[idx].groupName = groupName.trim();
    }
  }

  @override
  Future<void> deleteGroup(int groupId) async {
    _groupTeams.removeWhere((gt) => gt.groupId == groupId);
    _groups.removeWhere((g) => g.id == groupId);
  }

  @override
  Future<void> addTeamToGroup({
    required int tournamentId,
    required int groupId,
    required String teamName,
  }) async {
    final group = _groups.firstWhere(
      (g) => g.id == groupId,
      orElse: () => throw const RepositoryException('Group not found.'),
    );
    final alreadyInRound = _groupTeams.any(
      (gt) => gt.roundId == group.roundId && gt.teamName == teamName,
    );
    if (alreadyInRound) {
      throw RepositoryException(
        "'$teamName' is already assigned to a group in this round!",
      );
    }
    _groupTeams.add(
      _DemoGroupTeam(
        groupId: groupId,
        roundId: group.roundId,
        teamName: teamName,
      ),
    );
    final hasStanding = _standings.any(
      (s) => s.tournamentId == tournamentId && s.teamName == teamName,
    );
    if (!hasStanding) {
      _standings.add(
        StandingRow(
          id: _nextId++,
          tournamentId: tournamentId,
          teamName: teamName,
        ),
      );
    }
  }

  @override
  Future<int> generateRoundFixtures({
    required int tournamentId,
    required int roundId,
  }) async {
    final round = _rounds.firstWhere(
      (r) => r.id == roundId,
      orElse: () => throw const RepositoryException('Round not found.'),
    );
    final matchingTournaments =
        _tournaments.where((t) => t.id == tournamentId);
    final tName =
        matchingTournaments.isEmpty ? '' : matchingTournaments.first.name;
    int created = 0;
    int daysOffset = 1;
    for (final grp in _groups.where((g) => g.roundId == roundId)) {
      final teams = _groupTeams
          .where((gt) => gt.groupId == grp.id)
          .map((gt) => gt.teamName)
          .toList();
      if (teams.length < 2) continue;

      for (int leg = 1; leg <= 2; leg++) {
        for (int i = 0; i < teams.length; i++) {
          for (int j = 0; j < teams.length; j++) {
            if (i == j) continue;
            final home = leg == 1 ? teams[i] : teams[j];
            final away = leg == 1 ? teams[j] : teams[i];
            final homeClubs = _clubs.where((c) => c.clubName == home);
            final loc =
                homeClubs.isEmpty ? 'Home Ground' : homeClubs.first.location;
            final date = DateTime.now().add(Duration(days: daysOffset));
            daysOffset++;
            final dateStr =
                '${DateFormat('yyyy-MM-dd').format(date)} 16:00:00';
            _matches.add(
              MatchFixture(
                id: _nextId++,
                tournamentId: tournamentId,
                tournamentName: tName,
                homeTeam: home,
                awayTeam: away,
                matchDate: dateStr,
                stage: '${round.roundName} - ${grp.groupName} (Leg $leg)',
                location: loc,
                matchStatus: 'Scheduled',
              ),
            );
            created++;
          }
        }
      }
    }
    return created;
  }

  @override
  Future<void> resyncStandings(int tournamentId) async {
    for (int i = 0; i < _standings.length; i++) {
      if (_standings[i].tournamentId == tournamentId) {
        _standings[i] = StandingRow(
          id: _standings[i].id,
          tournamentId: tournamentId,
          teamName: _standings[i].teamName,
        );
      }
    }
    for (final m in _matches.where(
      (m) => m.tournamentId == tournamentId && m.matchStatus == 'Finished',
    )) {
      _applyMatchToStandings(
        tournamentId: tournamentId,
        homeTeam: m.homeTeam,
        awayTeam: m.awayTeam,
        homeScore: m.homeScore,
        awayScore: m.awayScore,
        direction: 1,
      );
    }
  }

  @override
  Future<void> addMatch({
    required int tournamentId,
    required String homeTeam,
    required String awayTeam,
    required String matchDate,
    required String stage,
    required String location,
  }) async {
    final matchingTournaments =
        _tournaments.where((t) => t.id == tournamentId);
    final tName =
        matchingTournaments.isEmpty ? '' : matchingTournaments.first.name;
    _matches.add(
      MatchFixture(
        id: _nextId++,
        tournamentId: tournamentId,
        tournamentName: tName,
        homeTeam: homeTeam,
        awayTeam: awayTeam,
        matchDate: matchDate.replaceAll('T', ' '),
        stage: stage,
        location: location,
        matchStatus: 'Scheduled',
      ),
    );
  }

  @override
  Future<void> editMatch({
    required int matchId,
    required String homeTeam,
    required String awayTeam,
    required String matchDate,
    required String stage,
    required String location,
  }) async {
    final idx = _matches.indexWhere((m) => m.id == matchId);
    if (idx != -1) {
      _matches[idx] = _matches[idx].copyWith(
        homeTeam: homeTeam,
        awayTeam: awayTeam,
        matchDate: matchDate.replaceAll('T', ' '),
        stage: stage,
        location: location,
      );
    }
  }

  @override
  Future<void> deleteMatch(int matchId) async {
    final idx = _matches.indexWhere((m) => m.id == matchId);
    if (idx != -1) {
      final m = _matches[idx];
      if (m.matchStatus == 'Finished') {
        _applyMatchToStandings(
          tournamentId: m.tournamentId,
          homeTeam: m.homeTeam,
          awayTeam: m.awayTeam,
          homeScore: m.homeScore,
          awayScore: m.awayScore,
          direction: -1,
        );
      }
      _matches.removeAt(idx);
    }
  }

  @override
  Future<void> updateMatchScore({
    required int matchId,
    required int homeScore,
    required int awayScore,
    required String matchStatus,
  }) async {
    final idx = _matches.indexWhere((m) => m.id == matchId);
    if (idx == -1) return;
    final old = _matches[idx];
    if (old.matchStatus == 'Finished') {
      _applyMatchToStandings(
        tournamentId: old.tournamentId,
        homeTeam: old.homeTeam,
        awayTeam: old.awayTeam,
        homeScore: old.homeScore,
        awayScore: old.awayScore,
        direction: -1,
      );
    }
    _matches[idx] = old.copyWith(
      homeScore: homeScore,
      awayScore: awayScore,
      matchStatus: matchStatus,
    );
    if (matchStatus == 'Finished') {
      _applyMatchToStandings(
        tournamentId: old.tournamentId,
        homeTeam: old.homeTeam,
        awayTeam: old.awayTeam,
        homeScore: homeScore,
        awayScore: awayScore,
        direction: 1,
      );
    }
  }

  void _applyMatchToStandings({
    required int tournamentId,
    required String homeTeam,
    required String awayTeam,
    required int homeScore,
    required int awayScore,
    required int direction,
  }) {
    final d = direction >= 0 ? 1 : -1;
    final homeWin = homeScore > awayScore ? 1 : 0;
    final awayWin = awayScore > homeScore ? 1 : 0;
    final draw = homeScore == awayScore ? 1 : 0;
    final homeLoss = homeScore < awayScore ? 1 : 0;
    final awayLoss = awayScore < homeScore ? 1 : 0;

    // Win = 3, Draw = 2, Loss = 1 (exact match to PHP logic)
    final homePts = (homeWin * 3) + (draw * 2) + (homeLoss * 1);
    final awayPts = (awayWin * 3) + (draw * 2) + (awayLoss * 1);

    final hIdx = _standings.indexWhere(
      (s) => s.tournamentId == tournamentId && s.teamName == homeTeam,
    );
    if (hIdx != -1) {
      final s = _standings[hIdx];
      _standings[hIdx] = s.copyWith(
        played: s.played + d,
        won: s.won + (homeWin * d),
        drawn: s.drawn + (draw * d),
        lost: s.lost + (homeLoss * d),
        goalsFor: s.goalsFor + (homeScore * d),
        goalsAgainst: s.goalsAgainst + (awayScore * d),
        points: s.points + (homePts * d),
      );
    }

    final aIdx = _standings.indexWhere(
      (s) => s.tournamentId == tournamentId && s.teamName == awayTeam,
    );
    if (aIdx != -1) {
      final s = _standings[aIdx];
      _standings[aIdx] = s.copyWith(
        played: s.played + d,
        won: s.won + (awayWin * d),
        drawn: s.drawn + (draw * d),
        lost: s.lost + (awayLoss * d),
        goalsFor: s.goalsFor + (awayScore * d),
        goalsAgainst: s.goalsAgainst + (homeScore * d),
        points: s.points + (awayPts * d),
      );
    }
  }

  @override
  Future<List<MatchFixture>> getFixturesToday() async {
    final today = DateFormat('yyyy-MM-dd').format(DateTime.now());
    return _matches
        .where((m) => m.matchDate.startsWith(today))
        .toList()
      ..sort((a, b) => a.matchDate.compareTo(b.matchDate));
  }
}

class _DemoGroup {
  final int id;
  final int tournamentId;
  final int roundId;
  String groupName;

  _DemoGroup({
    required this.id,
    required this.tournamentId,
    required this.roundId,
    required this.groupName,
  });
}

class _DemoGroupTeam {
  final int groupId;
  final int roundId;
  final String teamName;

  _DemoGroupTeam({
    required this.groupId,
    required this.roundId,
    required this.teamName,
  });
}
