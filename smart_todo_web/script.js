// ===========================
// TaskFlow - Clean & Functional
// ===========================

// State
const state = {
    tasks: [],
    currentView: 'all',
    editingTask: null,
    timer: {
        running: false,
        time: 1500,
        total: 1500,
        type: 'work'
    },
    settings: {
        workTime: 25,
        breakTime: 5,
        theme: 'light'
    },
    selectedDays: []
};

let timerInterval = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    setupEventListeners();
    renderTasks();
    updateStats();
    updateTimer();
});

// Local Storage
function loadData() {
    const saved = localStorage.getItem('taskflow');
    if (saved) {
        const data = JSON.parse(saved);
        state.tasks = data.tasks || [];
        state.settings = { ...state.settings, ...data.settings };
    }
    if (state.settings.theme === 'dark') {
        document.body.classList.add('dark-theme');
    }
}

function saveData() {
    localStorage.setItem('taskflow', JSON.stringify({
        tasks: state.tasks,
        settings: state.settings
    }));
}

// Event Listeners
function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const view = item.dataset.view;
            switchView(view);
        });
    });

    // Theme
    document.getElementById('themeBtn').addEventListener('click', toggleTheme);

    // Task Modal
    document.getElementById('addTaskBtn').addEventListener('click', () => openTaskModal());
    document.getElementById('saveTaskBtn').addEventListener('click', saveTask);
    document.getElementById('taskRecurring').addEventListener('change', (e) => {
        document.getElementById('recurringOptions').style.display = e.target.checked ? 'block' : 'none';
    });

    // Day selection
    document.querySelectorAll('.day-btn').forEach(btn => {
        btn.addEventListener('click', function () {
            this.classList.toggle('active');
            const day = parseInt(this.dataset.day);
            if (state.selectedDays.includes(day)) {
                state.selectedDays = state.selectedDays.filter(d => d !== day);
            } else {
                state.selectedDays.push(day);
            }
        });
    });

    // Timer
    document.getElementById('startBtn').addEventListener('click', toggleTimer);
    document.getElementById('resetBtn').addEventListener('click', resetTimer);
    document.getElementById('skipBtn').addEventListener('click', skipTimer);

    document.getElementById('workMin').addEventListener('change', (e) => {
        state.settings.workTime = parseInt(e.target.value);
        if (!state.timer.running) {
            state.timer.time = state.settings.workTime * 60;
            state.timer.total = state.settings.workTime * 60;
            updateTimer();
        }
        saveData();
    });

    document.getElementById('breakMin').addEventListener('change', (e) => {
        state.settings.breakTime = parseInt(e.target.value);
        saveData();
    });

    // Sounds
    document.querySelectorAll('.sound-slider').forEach(slider => {
        slider.addEventListener('input', (e) => {
            const volume = e.target.value;
            const sound = e.target.dataset.sound;
            // Here you would control actual audio playback
            console.log(`${sound}: ${volume}%`);
        });
    });
}

// View Switching
function switchView(view) {
    state.currentView = view;

    // Update nav
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.toggle('active', item.dataset.view === view);
    });

    // Update views
    if (view === 'focus') {
        document.getElementById('tasksView').classList.remove('active');
        document.getElementById('focusView').classList.add('active');
    } else {
        document.getElementById('focusView').classList.remove('active');
        document.getElementById('tasksView').classList.add('active');
        renderTasks();
    }
}

// Theme
function toggleTheme() {
    document.body.classList.toggle('dark-theme');
    state.settings.theme = document.body.classList.contains('dark-theme') ? 'dark' : 'light';
    saveData();
}

// Tasks
function renderTasks() {
    const container = document.getElementById('tasksList');
    let tasks = state.tasks;

    // Filter
    if (state.currentView === 'today') {
        const today = new Date().toISOString().split('T')[0];
        tasks = tasks.filter(t => t.date === today);
    } else if (state.currentView !== 'all') {
        return;
    }

    // Sort: incomplete first, then by date
    tasks = tasks.sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        if (!a.date && !b.date) return 0;
        if (!a.date) return 1;
        if (!b.date) return -1;
        return new Date(a.date) - new Date(b.date);
    });

    if (tasks.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M9 11l3 3L22 4M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/>
                </svg>
                <h3>لا توجد مهام</h3>
                <p>ابدأ بإضافة مهمة جديدة</p>
            </div>
        `;
        return;
    }

    container.innerHTML = tasks.map(task => `
        <div class="task-card ${task.completed ? 'completed' : ''}" data-id="${task.id}">
            <div class="task-header">
                <div class="task-checkbox ${task.completed ? 'checked' : ''}" onclick="toggleTask('${task.id}')">
                    ${task.completed ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3"><path d="M5 12l5 5L20 7"/></svg>' : ''}
                </div>
                <div class="task-content" onclick="editTask('${task.id}')">
                    <div class="task-title">${task.title}</div>
                    ${task.desc ? `<div class="task-desc">${task.desc}</div>` : ''}
                    <div class="task-meta">
                        ${task.priority ? `<span class="priority-badge priority-${task.priority}">${getPriorityText(task.priority)}</span>` : ''}
                        ${task.date ? `<span class="task-meta-item">📅 ${formatDate(task.date)}</span>` : ''}
                        ${task.recurring ? `<span class="task-meta-item">🔄 متكررة</span>` : ''}
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

function toggleTask(id) {
    const task = state.tasks.find(t => t.id === id);
    if (task) {
        task.completed = !task.completed;
        task.completedAt = task.completed ? new Date().toISOString() : null;
        saveData();
        renderTasks();
        updateStats();
        if (task.completed) {
            showToast('أحسنت! مهمة مكتملة ✓');
        }
    }
}

function editTask(id) {
    const task = state.tasks.find(t => t.id === id);
    if (!task) return;

    state.editingTask = task;
    document.getElementById('modalTitle').textContent = 'تعديل المهمة';
    document.getElementById('taskInput').value = task.title;
    document.getElementById('taskDesc').value = task.desc || '';
    document.getElementById('taskPriority').value = task.priority || 'medium';
    document.getElementById('taskDate').value = task.date || '';

    if (task.recurring) {
        document.getElementById('taskRecurring').checked = true;
        document.getElementById('recurringOptions').style.display = 'block';
        state.selectedDays = task.recurring.days || [];
        document.querySelectorAll('.day-btn').forEach(btn => {
            btn.classList.toggle('active', state.selectedDays.includes(parseInt(btn.dataset.day)));
        });
    }

    openTaskModal();
}

function openTaskModal() {
    document.getElementById('taskModal').classList.add('active');
    document.getElementById('taskInput').focus();
}

function closeModal() {
    document.getElementById('taskModal').classList.remove('active');
    resetModal();
}

function resetModal() {
    state.editingTask = null;
    state.selectedDays = [];
    document.getElementById('modalTitle').textContent = 'مهمة جديدة';
    document.getElementById('taskInput').value = '';
    document.getElementById('taskDesc').value = '';
    document.getElementById('taskPriority').value = 'medium';
    document.getElementById('taskDate').value = '';
    document.getElementById('taskRecurring').checked = false;
    document.getElementById('recurringOptions').style.display = 'none';
    document.querySelectorAll('.day-btn').forEach(btn => btn.classList.remove('active'));
}

function saveTask() {
    const title = document.getElementById('taskInput').value.trim();
    if (!title) {
        showToast('الرجاء إدخال عنوان المهمة');
        return;
    }

    const taskData = {
        title,
        desc: document.getElementById('taskDesc').value.trim(),
        priority: document.getElementById('taskPriority').value,
        date: document.getElementById('taskDate').value || null,
        recurring: null
    };

    if (document.getElementById('taskRecurring').checked && state.selectedDays.length > 0) {
        taskData.recurring = {
            days: state.selectedDays
        };
    }

    if (state.editingTask) {
        Object.assign(state.editingTask, taskData);
        showToast('تم تحديث المهمة');
    } else {
        const newTask = {
            id: Date.now().toString(),
            ...taskData,
            completed: false,
            createdAt: new Date().toISOString(),
            completedAt: null
        };
        state.tasks.push(newTask);
        showToast('تمت إضافة المهمة');
    }

    saveData();
    renderTasks();
    updateStats();
    closeModal();
}

function deleteTask(id) {
    if (confirm('هل تريد حذف هذه المهمة؟')) {
        state.tasks = state.tasks.filter(t => t.id !== id);
        saveData();
        renderTasks();
        updateStats();
        showToast('تم حذف المهمة');
    }
}

// Stats
function updateStats() {
    const today = new Date().toISOString().split('T')[0];
    const allCount = state.tasks.filter(t => !t.completed).length;
    const todayCount = state.tasks.filter(t => t.date === today && !t.completed).length;

    document.getElementById('allCount').textContent = allCount;
    document.getElementById('todayCount').textContent = todayCount;
}

// Timer
function toggleTimer() {
    if (state.timer.running) {
        pauseTimer();
    } else {
        startTimer();
    }
}

function startTimer() {
    state.timer.running = true;
    document.getElementById('startBtn').classList.add('playing');

    timerInterval = setInterval(() => {
        state.timer.time--;
        updateTimer();

        if (state.timer.time <= 0) {
            timerComplete();
        }
    }, 1000);
}

function pauseTimer() {
    state.timer.running = false;
    document.getElementById('startBtn').classList.remove('playing');
    clearInterval(timerInterval);
}

function resetTimer() {
    pauseTimer();
    state.timer.time = state.settings.workTime * 60;
    state.timer.total = state.settings.workTime * 60;
    state.timer.type = 'work';
    updateTimer();
}

function skipTimer() {
    timerComplete();
}

function timerComplete() {
    pauseTimer();

    if (state.timer.type === 'work') {
        state.timer.type = 'break';
        state.timer.time = state.settings.breakTime * 60;
        state.timer.total = state.settings.breakTime * 60;
        showToast('حان وقت الراحة! ☕');
    } else {
        state.timer.type = 'work';
        state.timer.time = state.settings.workTime * 60;
        state.timer.total = state.settings.workTime * 60;
        showToast('عودة للعمل! 💪');
    }

    updateTimer();
}

function updateTimer() {
    const minutes = Math.floor(state.timer.time / 60);
    const seconds = state.timer.time % 60;
    const display = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

    document.getElementById('timerTime').textContent = display;
    document.getElementById('timerLabel').textContent = state.timer.type === 'work' ? 'وقت التركيز' : 'وقت الراحة';

    // Update progress circle
    const progress = ((state.timer.total - state.timer.time) / state.timer.total) * 817;
    document.getElementById('timerCircle').style.strokeDashoffset = progress;
}

// Helpers
function formatDate(dateStr) {
    const date = new Date(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const taskDate = new Date(date);
    taskDate.setHours(0, 0, 0, 0);

    const diff = Math.floor((taskDate - today) / (1000 * 60 * 60 * 24));

    if (diff === 0) return 'اليوم';
    if (diff === 1) return 'غداً';
    if (diff === -1) return 'أمس';
    if (diff > 1 && diff <= 7) return `بعد ${diff} أيام`;

    return date.toLocaleDateString('ar-SA', { month: 'short', day: 'numeric' });
}

function getPriorityText(priority) {
    const map = { high: 'عالية', medium: 'متوسطة', low: 'منخفضة' };
    return map[priority] || priority;
}

function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Esc to close modal
    if (e.key === 'Escape' && document.getElementById('taskModal').classList.contains('active')) {
        closeModal();
    }

    // Ctrl/Cmd + K to add task
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        openTaskModal();
    }
});

console.log('TaskFlow initialized ✓');
