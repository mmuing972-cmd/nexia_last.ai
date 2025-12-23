/// ═══════════════════════════════════════════════════════════════════════════
/// 🚀 SMART TO-DO APP - ULTIMATE EDITION (Fixed & Optimized)
/// ═══════════════════════════════════════════════════════════════════════════

import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:freezed_annotation/freezed_annotation.dart';
import 'package:isar/isar.dart';
import 'package:path_provider/path_provider.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:uuid/uuid.dart';
import 'package:intl/intl.dart' as intl;

// Required for Code Generation
// Run: flutter pub run build_runner build --delete-conflicting-outputs
part 'main.freezed.dart';
part 'main.g.dart';

// ═══════════════════════════════════════════════════════════════════════════
// 1. CORE & UTILS
// ═══════════════════════════════════════════════════════════════════════════

class Haptics {
  static void light() => HapticFeedback.lightImpact();
  static void medium() => HapticFeedback.mediumImpact();
  static void heavy() => HapticFeedback.heavyImpact();
  static void success() => HapticFeedback.vibrate();
  static void error() => HapticFeedback.heavyImpact();
}

extension DateTimeX on DateTime {
  bool get isToday {
    final now = DateTime.now();
    return year == now.year && month == now.month && day == now.day;
  }

  bool get isTomorrow {
    final now = DateTime.now();
    final tomorrow = now.add(const Duration(days: 1));
    return year == tomorrow.year && month == tomorrow.month && day == tomorrow.day;
  }

  String format(String locale) {
    if (isToday) return locale == 'ar' ? 'اليوم' : 'Today';
    if (isTomorrow) return locale == 'ar' ? 'غداً' : 'Tomorrow';
    return intl.DateFormat('EEE, d MMM', locale).format(this);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 2. DOMAIN LAYER (Entities)
// ═══════════════════════════════════════════════════════════════════════════

enum TaskPriority { low, medium, high, urgent }

extension TaskPriorityX on TaskPriority {
  Color get color {
    switch (this) {
      case TaskPriority.low: return const Color(0xFF4A9EFF);
      case TaskPriority.medium: return const Color(0xFFFFB946);
      case TaskPriority.high: return const Color(0xFFFF5757);
      case TaskPriority.urgent: return const Color(0xFFFF0000);
    }
  }

  String label(String locale) {
    if (locale == 'ar') {
      switch (this) {
        case TaskPriority.low: return 'منخفضة';
        case TaskPriority.medium: return 'متوسطة';
        case TaskPriority.high: return 'عالية';
        case TaskPriority.urgent: return 'عاجلة';
      }
    } else {
      return name[0].toUpperCase() + name.substring(1);
    }
  }

  int toInt() => index;
  static TaskPriority fromInt(int idx) => TaskPriority.values[idx];
}

class Task {
  final String id;
  final String title;
  final String? description;
  final DateTime? dueDate;
  final TaskPriority priority;
  final bool isCompleted;
  final DateTime createdAt;
  final DateTime updatedAt;

  const Task({
    required this.id,
    required this.title,
    this.description,
    this.dueDate,
    this.priority = TaskPriority.medium,
    this.isCompleted = false,
    required this.createdAt,
    required this.updatedAt,
  });

  factory Task.create({
    required String title,
    String? description,
    DateTime? dueDate,
    TaskPriority priority = TaskPriority.medium,
  }) {
    final now = DateTime.now();
    return Task(
      id: const Uuid().v4(),
      title: title,
      description: description,
      dueDate: dueDate,
      priority: priority,
      createdAt: now,
      updatedAt: now,
    );
  }

  Task copyWith({
    String? title,
    String? description,
    DateTime? dueDate,
    TaskPriority? priority,
    bool? isCompleted,
  }) {
    return Task(
      id: id,
      title: title ?? this.title,
      description: description ?? this.description,
      dueDate: dueDate ?? this.dueDate,
      priority: priority ?? this.priority,
      isCompleted: isCompleted ?? this.isCompleted,
      createdAt: createdAt,
      updatedAt: DateTime.now(),
    );
  }

  Task complete() => copyWith(isCompleted: true);
  Task uncomplete() => copyWith(isCompleted: false);
}

// ═══════════════════════════════════════════════════════════════════════════
// 3. DATA LAYER (Persistence)
// ═══════════════════════════════════════════════════════════════════════════

/// [FIX] Switched to standard Isar Collection class instead of Freezed
/// This resolves the 'required int isarId' generator conflict.
@Collection()
class TaskModel {
  @Id()
  int isarId = Isar.autoIncrement;

  @Index(unique: true, replace: true)
  late String id;

  late String title;
  String? description;
  DateTime? dueDate;
  int priority = 1;
  bool isCompleted = false;
  late DateTime createdAt;
  late DateTime updatedAt;

  // Default Constructor for Isar
  TaskModel();

  // Mapper: Entity -> Model
  static TaskModel fromEntity(Task task) {
    return TaskModel()
      ..id = task.id
      ..title = task.title
      ..description = task.description
      ..dueDate = task.dueDate
      ..priority = task.priority.toInt()
      ..isCompleted = task.isCompleted
      ..createdAt = task.createdAt
      ..updatedAt = task.updatedAt;
  }

  // Mapper: Model -> Entity
  Task toEntity() {
    return Task(
      id: id,
      title: title,
      description: description,
      dueDate: dueDate,
      priority: TaskPriorityX.fromInt(priority),
      isCompleted: isCompleted,
      createdAt: createdAt,
      updatedAt: updatedAt,
    );
  }
}

class IsarService {
  static Isar? _isar;
  static Future<Isar> get instance async {
    if (_isar != null) return _isar!;
    final dir = await getApplicationDocumentsDirectory();
    _isar = await Isar.open([TaskModelSchema], directory: dir.path);
    return _isar!;
  }
}

class TaskRepository {
  Future<Isar> get _db => IsarService.instance;

  Stream<List<Task>> watchTasks() async* {
    final db = await _db;
    yield* db.taskModels.where().watch(fireImmediately: true).map(
          (models) => models.map((m) => m.toEntity()).toList(),
        );
  }

  Future<void> save(Task task) async {
    final db = await _db;
    await db.writeTxn(() async {
      // Find existing by UUID to preserve IsarID
      final existing = await db.taskModels.filter().idEqualTo(task.id).findFirst();
      
      final model = TaskModel.fromEntity(task);
      // If it exists, we must reuse the autoResponsive IsarID
      if (existing != null) {
        model.isarId = existing.isarId;
      }
      
      await db.taskModels.put(model);
    });
  }

  Future<void> delete(String id) async {
    final db = await _db;
    await db.writeTxn(() async {
      await db.taskModels.filter().idEqualTo(id).deleteAll();
    });
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 4. SETTINGS & LOCALIZATION
// ═══════════════════════════════════════════════════════════════════════════

@freezed
class AppSettings with _$AppSettings {
  const factory AppSettings({
    @Default(Locale('ar')) Locale locale,
    @Default(true) bool isDarkMode,
    @Default(true) bool soundEnabled,
  }) = _AppSettings;
}

class SettingsNotifier extends StateNotifier<AppSettings> {
  SettingsNotifier() : super(const AppSettings()) {
    _load();
  }

  Future<void> _load() async {
    final prefs = await SharedPreferences.getInstance();
    final langCode = prefs.getString('lang') ?? 'ar';
    final dark = prefs.getBool('dark') ?? true;
    final sound = prefs.getBool('sound') ?? true;
    state = AppSettings(
      locale: Locale(langCode),
      isDarkMode: dark,
      soundEnabled: sound,
    );
  }

  Future<void> toggleLanguage() async {
    final newLocale = state.locale.languageCode == 'ar' 
        ? const Locale('en') 
        : const Locale('ar');
    state = state.copyWith(locale: newLocale);
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('lang', newLocale.languageCode);
  }

  Future<void> toggleTheme() async {
    state = state.copyWith(isDarkMode: !state.isDarkMode);
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool('dark', state.isDarkMode);
  }

  Future<void> toggleSound() async {
    state = state.copyWith(soundEnabled: !state.soundEnabled);
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool('sound', state.soundEnabled);
  }
}

final settingsProvider = StateNotifierProvider<SettingsNotifier, AppSettings>((ref) {
  return SettingsNotifier();
});

class AppStrings {
  final Locale locale;
  AppStrings(this.locale);

  bool get isAr => locale.languageCode == 'ar';

  String get appName => isAr ? 'المهام الذكية' : 'Smart To-Do';
  String get addTaskHint => isAr ? 'أضف مهمة... (مثال: اجتماع غداً)' : 'Add task... (e.g. Meeting tomorrow)';
  String get tasks => isAr ? 'المهام' : 'Tasks';
  String get settings => isAr ? 'الإعدادات' : 'Settings';
  String get language => isAr ? 'اللغة' : 'Language';
  String get darkMode => isAr ? 'الوضع الليلي' : 'Dark Mode';
  String get sound => isAr ? 'الأصوات' : 'Sound Effects';
  String get noTasks => isAr ? 'لا توجد مهام! 🎉' : 'No tasks yet! 🎉';
  String get all => isAr ? 'الكل' : 'All';
  String get today => isAr ? 'اليوم' : 'Today';
  String get upcoming => isAr ? 'قادمة' : 'Upcoming';
  String get completed => isAr ? 'مكتملة' : 'Done';
}

final stringsProvider = Provider((ref) {
  final locale = ref.watch(settingsProvider).locale;
  return AppStrings(locale);
});


// ═══════════════════════════════════════════════════════════════════════════
// 5. NLP ENGINE
// ═══════════════════════════════════════════════════════════════════════════

class NLPProcessor {
  static (String title, DateTime? date, TaskPriority priority) parse(String input) {
    String title = input;
    DateTime? date;
    TaskPriority priority = TaskPriority.medium;
    
    final lower = input.toLowerCase();

    // 1. Detect Priority
    if (lower.contains('عاجل') || lower.contains('urgent') || lower.contains('!!')) {
      priority = TaskPriority.high;
      title = title.replaceAll('!!', '').replaceAll('عاجل', '').replaceAll('urgent', '');
    }
    if (lower.contains('مهم') || lower.contains('important')) {
      priority = TaskPriority.high;
    }

    // 2. Detect Date
    final now = DateTime.now();
    if (lower.contains('غدا') || lower.contains('tomorrow')) {
      date = now.add(const Duration(days: 1));
      title = title.replaceAll('غدا', '').replaceAll('tomorrow', '');
    }

    return (title.trim(), date, priority);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 6. UI & WIDGETS
// ═══════════════════════════════════════════════════════════════════════════

final repositoryProvider = Provider((ref) => TaskRepository());

final taskListProvider = StreamProvider<List<Task>>((ref) {
  return ref.watch(repositoryProvider).watchTasks();
});

final taskFilterProvider = StateProvider<TaskFilter>((ref) => TaskFilter.all);

enum TaskFilter { all, today, upcoming, completed }

final filteredTasksProvider = Provider<List<Task>>((ref) {
  final tasks = ref.watch(taskListProvider).value ?? [];
  final filter = ref.watch(taskFilterProvider);
  final now = DateTime.now();

  switch (filter) {
    case TaskFilter.all:
      return tasks;
    case TaskFilter.today:
      return tasks.where((t) => t.dueDate?.isToday ?? false).toList();
    case TaskFilter.upcoming:
      return tasks.where((t) => !t.isCompleted && (t.dueDate?.isAfter(now) ?? false)).toList();
    case TaskFilter.completed:
      return tasks.where((t) => t.isCompleted).toList();
  }
});

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await IsarService.instance;
  
  SystemChrome.setSystemUIOverlayStyle(const SystemUiOverlayStyle(
    statusBarColor: Colors.transparent,
    systemNavigationBarColor: Colors.black,
  ));

  runApp(const ProviderScope(child: UltimateTodoApp()));
}

class UltimateTodoApp extends ConsumerWidget {
  const UltimateTodoApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final settings = ref.watch(settingsProvider);
    
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      locale: settings.locale,
      supportedLocales: const [Locale('ar'), Locale('en')],
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      themeMode: settings.isDarkMode ? ThemeMode.dark : ThemeMode.light,
      theme: ThemeData(
        useMaterial3: true,
        fontFamily: settings.locale.languageCode == 'ar' ? 'Cairo' : 'Inter',
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF00E5CC)),
      ),
      darkTheme: ThemeData(
        useMaterial3: true,
        brightness: Brightness.dark,
        scaffoldBackgroundColor: Colors.black,
        fontFamily: settings.locale.languageCode == 'ar' ? 'Cairo' : 'Inter',
        colorScheme: const ColorScheme.dark(
          primary: Color(0xFF00E5CC),
          secondary: Color(0xFFB794F6),
          surface: Color(0xFF151515),
          background: Colors.black,
        ),
      ),
      home: const HomePage(),
    );
  }
}

class HomePage extends ConsumerWidget {
  const HomePage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final strings = ref.watch(stringsProvider);
    final tasks = ref.watch(filteredTasksProvider);

    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            _buildHeader(context, ref, strings),
            const DashboardStats(),
            _buildFilters(ref, strings),
            Expanded(
              child: tasks.isEmpty
                  ? _EmptyState(msg: strings.noTasks)
                  : ListView.builder(
                      padding: const EdgeInsets.fromLTRB(16, 0, 16, 80),
                      itemCount: tasks.length,
                      itemBuilder: (context, index) {
                        return TaskCard(task: tasks[index])
                            .animate()
                            .fadeIn(delay: (50 * index).ms)
                            .slideY(begin: 0.2, end: 0);
                      },
                    ),
            ),
          ],
        ),
      ),
      bottomSheet: const SmartInputBar(),
    );
  }

  Widget _buildHeader(BuildContext context, WidgetRef ref, AppStrings strings) {
    return Padding(
      padding: const EdgeInsets.all(24),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                strings.appName,
                style: const TextStyle(
                  fontSize: 28, 
                  fontWeight: FontWeight.w900,
                  letterSpacing: -1,
                ),
              ).animate().shimmer(duration: 2.seconds, color: const Color(0xFF00E5CC).withOpacity(0.3)),
              const Text(
                'Make it happen.',
                style: TextStyle(color: Colors.grey, fontSize: 14),
              ),
            ],
          ),
          IconButton(
            icon: const Icon(Icons.settings_outlined),
            onPressed: () => _showSettings(context, ref, strings),
          ),
        ],
      ),
    );
  }

  Widget _buildFilters(WidgetRef ref, AppStrings strings) {
    final current = ref.watch(taskFilterProvider);
    return SizedBox(
      height: 60,
      child: ListView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        children: [
          _FilterChip(
            label: strings.all,
            selected: current == TaskFilter.all,
            onTap: () => ref.read(taskFilterProvider.notifier).state = TaskFilter.all,
          ),
          _FilterChip(
            label: strings.today,
            selected: current == TaskFilter.today,
            onTap: () => ref.read(taskFilterProvider.notifier).state = TaskFilter.today,
          ),
          _FilterChip(
            label: strings.upcoming,
            selected: current == TaskFilter.upcoming,
            onTap: () => ref.read(taskFilterProvider.notifier).state = TaskFilter.upcoming,
          ),
          _FilterChip(
            label: strings.completed,
            selected: current == TaskFilter.completed,
            onTap: () => ref.read(taskFilterProvider.notifier).state = TaskFilter.completed,
          ),
        ],
      ),
    );
  }

  void _showSettings(BuildContext context, WidgetRef ref, AppStrings strings) {
    showModalBottomSheet(
      context: context,
      backgroundColor: const Color(0xFF1A1A1A),
      builder: (context) => const SettingsSheet(),
    );
  }
}

class DashboardStats extends ConsumerWidget {
  const DashboardStats({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final tasks = ref.watch(taskListProvider).value ?? [];
    final completed = tasks.where((t) => t.isCompleted).length;
    final total = tasks.length;
    final progress = total == 0 ? 0.0 : completed / total;

    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        gradient: const LinearGradient(
          colors: [Color(0xFF222222), Color(0xFF111111)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        border: Border.all(color: Colors.white10),
      ),
      child: Row(
        children: [
          CircularProgressIndicator(
            value: progress,
            backgroundColor: Colors.white10,
            color: const Color(0xFF00E5CC),
            strokeWidth: 8,
          ),
          const SizedBox(width: 20),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '${(progress * 100).toInt()}% Done',
                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18),
              ),
              Text(
                '$completed / $total Tasks',
                style: const TextStyle(color: Colors.grey),
              ),
            ],
          ),
        ],
      ),
    ).animate().scale(delay: 200.ms);
  }
}

class _FilterChip extends StatelessWidget {
  final String label;
  final bool selected;
  final VoidCallback onTap;

  const _FilterChip({required this.label, required this.selected, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: (){
        Haptics.light();
        onTap();
      },
      child: AnimatedContainer(
        duration: 200.ms,
        margin: const EdgeInsets.only(right: 8),
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
        decoration: BoxDecoration(
          color: selected ? const Color(0xFF00E5CC) : const Color(0xFF1A1A1A),
          borderRadius: BorderRadius.circular(20),
        ),
        child: Text(
          label,
          style: TextStyle(
            color: selected ? Colors.black : Colors.white,
            fontWeight: selected ? FontWeight.bold : FontWeight.normal,
          ),
        ),
      ),
    );
  }
}

class TaskCard extends ConsumerWidget {
  final Task task;
  const TaskCard({super.key, required this.task});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final strings = ref.watch(stringsProvider);
    final isAr = strings.isAr;

    return Dismissible(
      key: Key(task.id),
      background: Container(
        margin: const EdgeInsets.all(8),
        decoration: BoxDecoration(
          color: Colors.red.withOpacity(0.8),
          borderRadius: BorderRadius.circular(16),
        ),
        alignment: isAr ? Alignment.centerLeft : Alignment.centerRight,
        padding: const EdgeInsets.symmetric(horizontal: 20),
        child: const Icon(Icons.delete, color: Colors.white),
      ),
      onDismissed: (_) {
        Haptics.medium();
        ref.read(repositoryProvider).delete(task.id);
      },
      child: Container(
        margin: const EdgeInsets.only(bottom: 12),
        decoration: BoxDecoration(
          color: const Color(0xFF1A1A1A),
          borderRadius: BorderRadius.circular(16),
          border: Border(
            left: BorderSide(
              color: task.priority.color, // Color from Extension
              width: 4,
            ),
          ),
        ),
        child: ListTile(
          contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
          leading: GestureDetector(
            onTap: () {
              Haptics.success();
              final updated = task.isCompleted ? task.uncomplete() : task.complete();
              ref.read(repositoryProvider).save(updated);
            },
            child: AnimatedContainer(
              duration: 300.ms,
              width: 28,
              height: 28,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: task.isCompleted ? const Color(0xFF4ADE80) : Colors.transparent,
                border: Border.all(
                  color: task.isCompleted ? const Color(0xFF4ADE80) : Colors.grey,
                  width: 2,
                ),
              ),
              child: task.isCompleted
                  ? const Icon(Icons.check, size: 16, color: Colors.black).animate().scale()
                  : null,
            ),
          ),
          title: Text(
            task.title,
            style: TextStyle(
              decoration: task.isCompleted ? TextDecoration.lineThrough : null,
              decorationColor: Colors.grey,
              color: task.isCompleted ? Colors.grey : Colors.white,
              fontWeight: FontWeight.w500,
            ),
          ),
          subtitle: task.dueDate != null
              ? Row(
                  children: [
                    Icon(Icons.calendar_today, size: 12, color: task.priority.color),
                    const SizedBox(width: 4),
                    Text(
                      task.dueDate!.format(strings.locale.languageCode),
                      style: TextStyle(
                        color: task.dueDate!.isBefore(DateTime.now()) && !task.isCompleted
                            ? Colors.red
                            : Colors.grey,
                        fontSize: 12,
                      ),
                    ),
                  ],
                )
              : null,
          trailing: task.priority == TaskPriority.high
              ? const Icon(Icons.flag, color: Colors.red, size: 20)
              : null,
        ),
      ),
    );
  }
}

class SmartInputBar extends ConsumerStatefulWidget {
  const SmartInputBar({super.key});
  @override
  ConsumerState<SmartInputBar> createState() => _SmartInputBarState();
}

class _SmartInputBarState extends ConsumerState<SmartInputBar> {
  final _controller = TextEditingController();
  
  String? _previewTitle;
  DateTime? _previewDate;
  TaskPriority _previewPriority = TaskPriority.medium;

  @override
  void initState() {
    super.initState();
    _controller.addListener(_onTextChanged);
  }

  void _onTextChanged() {
    if (_controller.text.isEmpty) {
      setState(() => _previewTitle = null);
      return;
    }
    final result = NLPProcessor.parse(_controller.text);
    setState(() {
      _previewTitle = result.$1;
      _previewDate = result.$2;
      _previewPriority = result.$3;
    });
  }

  void _submit() {
    if (_controller.text.isEmpty) return;
    Haptics.medium();

    final task = Task.create(
      title: _previewTitle ?? _controller.text,
      dueDate: _previewDate,
      priority: _previewPriority,
    );

    ref.read(repositoryProvider).save(task);
    _controller.clear();
  }

  @override
  Widget build(BuildContext context) {
    final strings = ref.watch(stringsProvider);

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFF111111),
        border: Border(top: BorderSide(color: Colors.white.withOpacity(0.1))),
      ),
      child: SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (_previewTitle != null)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Row(
                  children: [
                    if (_previewDate != null)
                      _InfoChip(
                        icon: Icons.calendar_today,
                        label: _previewDate!.format(strings.locale.languageCode),
                        color: Colors.blue,
                      ),
                    if (_previewPriority != TaskPriority.medium)
                      _InfoChip(
                        icon: Icons.flag,
                        label: _previewPriority.name,
                        color: Colors.red,
                      ),
                  ],
                ),
              ),
            Row(
              children: [
                Expanded(
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    decoration: BoxDecoration(
                      color: const Color(0xFF222222),
                      borderRadius: BorderRadius.circular(24),
                    ),
                    child: TextField(
                      controller: _controller,
                      style: const TextStyle(color: Colors.white),
                      decoration: InputDecoration(
                        hintText: strings.addTaskHint,
                        hintStyle: const TextStyle(color: Colors.grey),
                        border: InputBorder.none,
                      ),
                      onSubmitted: (_) => _submit(),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                FloatingActionButton.small(
                  backgroundColor: const Color(0xFF00E5CC),
                  foregroundColor: Colors.black,
                  onPressed: _submit,
                  child: const Icon(Icons.arrow_upward),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _InfoChip extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;
  const _InfoChip({required this.icon, required this.label, required this.color});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(right: 8),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
      decoration: BoxDecoration(
        color: color.withOpacity(0.2),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: color.withOpacity(0.5)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 12, color: color),
          const SizedBox(width: 4),
          Text(label, style: TextStyle(color: color, fontSize: 12, fontWeight: FontWeight.bold)),
        ],
      ),
    ).animate().scale();
  }
}

class SettingsSheet extends ConsumerWidget {
  const SettingsSheet({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final settings = ref.watch(settingsProvider);
    final strings = ref.watch(stringsProvider);
    final notifier = ref.read(settingsProvider.notifier);

    return Container(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(strings.settings, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
          const SizedBox(height: 24),
          
          _SettingTile(
            icon: Icons.language,
            title: strings.language,
            value: settings.locale.languageCode.toUpperCase(),
            onTap: () => notifier.toggleLanguage(),
          ),
          _SettingTile(
            icon: Icons.dark_mode,
            title: strings.darkMode,
            value: settings.isDarkMode ? 'ON' : 'OFF',
            onTap: () => notifier.toggleTheme(),
          ),
          _SettingTile(
            icon: Icons.volume_up,
            title: strings.sound,
            value: settings.soundEnabled ? 'ON' : 'OFF',
            onTap: () => notifier.toggleSound(),
          ),
          
          const SizedBox(height: 20),
        ],
      ),
    );
  }
}

class _SettingTile extends StatelessWidget {
  final IconData icon;
  final String title;
  final String value;
  final VoidCallback onTap;

  const _SettingTile({required this.icon, required this.title, required this.value, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return ListTile(
      leading: Container(
        padding: const EdgeInsets.all(8),
        decoration: BoxDecoration(
          color: Colors.white10,
          borderRadius: BorderRadius.circular(8),
        ),
        child: Icon(icon, color: Colors.white),
      ),
      title: Text(title),
      trailing: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        decoration: BoxDecoration(
          color: const Color(0xFF00E5CC).withOpacity(0.2),
          borderRadius: BorderRadius.circular(20),
        ),
        child: Text(
          value,
          style: const TextStyle(
            color: Color(0xFF00E5CC),
            fontWeight: FontWeight.bold,
          ),
        ),
      ),
      onTap: () {
        Haptics.light();
        onTap();
      },
    );
  }
}

class _EmptyState extends StatelessWidget {
  final String msg;
  const _EmptyState({required this.msg});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(Icons.task, size: 80, color: Colors.white.withOpacity(0.1))
              .animate(onPlay: (c) => c.repeat())
              .shimmer(duration: 2.seconds),
          const SizedBox(height: 16),
          Text(msg, style: const TextStyle(color: Colors.grey, fontSize: 18)),
        ],
      ),
    );
  }
}
