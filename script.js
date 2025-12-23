/* =========================================
   2. CHAT APP LOGIC (Nexia.Ai)
   ========================================= */

document.addEventListener('DOMContentLoaded', () => {
    // Check if we are on the App page
    const chatContainer = document.getElementById('chatContainer');

    if (chatContainer) {
        console.log("Nexia.Ai Chat Mode Activated");

        // [FORCE-UPDATE] Enforce the Latest User Key
        const targetKey = "AIzaSyAPv3G-J348zCs1rCkM4fWL0uBadXN0PKE";
        if (localStorage.getItem('nexai_api_key') !== targetKey) {
            localStorage.setItem('nexai_api_key', targetKey);
            console.log("Nexia: Key updated to latest user request.");
        }



        // DOM Elements
        const sidebar = document.getElementById('sidebar');
        const menuBtn = document.getElementById('menuBtn');
        const closeSidebarBtn = document.getElementById('closeSidebar');
        const emptyState = document.getElementById('emptyState');
        const historyList = document.getElementById('historyList');
        const topicInput = document.getElementById('topicInput');
        const generateBtn = document.getElementById('generateBtn');

        // Settings
        const settingsModal = document.getElementById('settingsModal');
        const openSettingsBtn = document.getElementById('openSettingsBtn');
        const closeSettingsBtn = document.getElementById('closeSettings');
        const saveSettingsBtn = document.getElementById('saveSettingsBtn');
        const modalApiKey = document.getElementById('modalApiKey');
        const systemInstructionInput = document.getElementById('systemInstruction');
        const voiceBtn = document.getElementById('voiceBtn');

        // State
        let allSessions = [];
        let currentSessionId = null;

        // --- LocalStorage Logic ---

        function saveSessions() {
            localStorage.setItem('nexai_sessions', JSON.stringify(allSessions));
        }

        function sanitizeSessions(sessions) {
            sessions.forEach(session => {
                const clean = [];
                let lastRole = null;
                session.messages.forEach(msg => {
                    if (msg.role === 'user' && lastRole === 'user') {
                        clean.push({ role: 'model', parts: [{ text: '⚠️ حدث خطأ في الاتصال، لم يتم حفظ الرد.' }] });
                    }
                    clean.push(msg);
                    lastRole = msg.role;
                });
                session.messages = clean;
            });
            return sessions;
        }

        function loadSessions() {
            const saved = localStorage.getItem('nexai_sessions');
            if (saved) {
                allSessions = JSON.parse(saved);
                allSessions = sanitizeSessions(allSessions);
                saveSessions();
                renderHistoryList();
            }
        }

        const FALLBACK_KEY = "AIzaSyAPv3G-J348zCs1rCkM4fWL0uBadXN0PKE";

        function loadSettings() {
            const savedKey = localStorage.getItem('nexai_api_key');
            const savedInst = localStorage.getItem('nexai_system_instruction');
            // If savedKey exists, use it. If not, show the fallback key (so user knows it's there)
            modalApiKey.value = savedKey || FALLBACK_KEY;

            if (savedInst) systemInstructionInput.value = savedInst;
        }

        // Save Settings
        if (saveSettingsBtn) {
            saveSettingsBtn.addEventListener('click', () => {
                localStorage.setItem('nexai_api_key', modalApiKey.value.trim());
                localStorage.setItem('nexai_system_instruction', systemInstructionInput.value.trim());
                settingsModal.classList.remove('active');
                alert('تم حفظ الإعدادات! ✅');
            });
        }

        // Hard Reset
        const hardResetBtn = document.getElementById('hardResetBtn');
        if (hardResetBtn) {
            hardResetBtn.addEventListener('click', () => {
                if (confirm('هل أنت متأكد؟ سيتم حذف جميع المحادثات والمفاتيح المسجلة.')) {
                    localStorage.clear();
                    location.reload();
                }
            });
        }

        // Test API Key Function
        const testKeyBtn = document.getElementById('testKeyBtn');
        const testResult = document.getElementById('testResult');

        if (testKeyBtn) {
            testKeyBtn.addEventListener('click', async () => {
                const key = modalApiKey.value.trim();
                if (!key || key.length < 20) {
                    testResult.style.display = 'block';
                    testResult.style.color = '#ef4444';
                    testResult.innerText = '❌ الرجاء إدخال مفتاح صالح.';
                    return;
                }

                testKeyBtn.disabled = true;
                testKeyBtn.innerHTML = '<ion-icon name="hour-glass-outline"></ion-icon> جاري فحص المفتاح...';
                testResult.style.display = 'block';
                testResult.innerHTML = `<div style="text-align:left; direction:ltr; font-family:monospace; font-size:0.75rem;">Testing Key...</div>`;

                // Use stable model for testing
                const testModel = "gemini-1.5-flash";

                try {
                    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${testModel}:generateContent?key=${key}`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            contents: [{ role: "user", parts: [{ text: "Hello" }] }]
                        })
                    });

                    const data = await response.json();

                    if (response.ok && data.candidates) {
                        testResult.innerHTML = `<div style="color:#22c55e; font-size:0.9rem; font-weight:bold;">✅ المفتاح يعمل بنجاح!</div>`;
                        localStorage.setItem('nexai_api_key', key);
                    } else {
                        const errorMsg = data.error ? `${data.error.code}: ${data.error.message}` : response.statusText;
                        testResult.innerHTML = `<div style="color:#ef4444; font-size:0.8rem;">❌ خطأ (${errorMsg})</div>`;
                        console.error("Test Failed:", data);
                        // Add helpful hint
                        if (errorMsg.includes("400") || errorMsg.includes("INVALID_ARGUMENT")) {
                            testResult.innerHTML += `<div style="color:#aaa; font-size:0.7rem;">تأكد من عدم وجود مسافات زائدة في المفتاح.</div>`;
                        }
                    }
                } catch (e) {
                    testResult.innerHTML = `<div style="color:#ef4444; font-size:0.8rem;">❌ فشل الاتصال بالشبكة (${e.message})</div>`;
                }

                testKeyBtn.disabled = false;
                testKeyBtn.innerHTML = '<ion-icon name="pulse-outline"></ion-icon> إعادة الاختبار';
            });
        }



        // Modal Toggle
        if (openSettingsBtn) openSettingsBtn.addEventListener('click', () => {
            loadSettings();
            settingsModal.classList.add('active');
        });
        if (closeSettingsBtn) closeSettingsBtn.addEventListener('click', () => settingsModal.classList.remove('active'));

        // Voice Input
        if (voiceBtn) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (SpeechRecognition) {
                const recognition = new SpeechRecognition();
                recognition.lang = 'ar-SA';
                recognition.continuous = false;

                voiceBtn.addEventListener('click', () => {
                    if (voiceBtn.classList.contains('recording')) {
                        recognition.stop();
                    } else {
                        recognition.start();
                    }
                });

                recognition.onstart = () => voiceBtn.classList.add('recording');
                recognition.onend = () => voiceBtn.classList.remove('recording');

                recognition.onresult = (event) => {
                    const transcript = event.results[0][0].transcript;
                    topicInput.value += (topicInput.value ? ' ' : '') + transcript;
                    const e = new Event('input', { bubbles: true });
                    topicInput.dispatchEvent(e);
                    topicInput.focus();
                };
            } else {
                voiceBtn.style.display = 'none';
            }
        }

        // --- Sidebar Logic ---
        function toggleSidebar() {
            sidebar.classList.toggle('open');
        }

        if (menuBtn) menuBtn.addEventListener('click', toggleSidebar);
        if (closeSidebarBtn) closeSidebarBtn.addEventListener('click', toggleSidebar);

        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 768 && sidebar.classList.contains('open')) {
                if (!sidebar.contains(e.target) && !menuBtn.contains(e.target)) {
                    sidebar.classList.remove('open');
                }
            }
        });

        // --- Session & History Logic ---
        function renderHistoryList() {
            historyList.innerHTML = '';
            if (allSessions.length === 0) return;

            const groupLabel = document.createElement('span');
            groupLabel.className = 'history-group-label';
            groupLabel.textContent = 'اليوم';
            historyList.appendChild(groupLabel);

            allSessions.slice().reverse().forEach(session => {
                const btn = document.createElement('button');
                btn.className = `history-item ${session.id === currentSessionId ? 'active' : ''}`;
                btn.innerHTML = `<ion-icon name="chatbubble-outline"></ion-icon> ${session.title}`;
                btn.addEventListener('click', () => loadSession(session.id));
                historyList.appendChild(btn);
            });
        }

        if (newChatBtn) {
            newChatBtn.addEventListener('click', () => {
                currentSessionId = null;
                chatContainer.innerHTML = '';
                emptyState.style.display = 'flex';
                // Reset input
                topicInput.value = '';
                topicInput.style.height = 'auto';
                generateBtn.classList.remove('active');
                generateBtn.disabled = true;

                // Close sidebar on mobile
                if (window.innerWidth <= 768) sidebar.classList.remove('open');

                // Update active state in history list
                document.querySelectorAll('.history-item').forEach(btn => btn.classList.remove('active'));
            });
        }

        function createNewSession(firstMessage = "محادثة جديدة") {
            const id = Date.now();
            const session = {
                id: id,
                title: firstMessage.substring(0, 20) + (firstMessage.length > 20 ? '...' : ''),
                timestamp: id,
                messages: []
            };
            allSessions.push(session);
            currentSessionId = id;
            saveSessions();
            renderHistoryList();
            return session;
        }

        function loadSession(id) {
            currentSessionId = id;
            const session = allSessions.find(s => s.id === id);
            if (!session) return;

            // Clear UI
            chatContainer.innerHTML = '';
            emptyState.style.display = 'none';
            chatContainer.classList.remove('hidden');

            // Render Messages
            session.messages.forEach(msg => {
                appendMessageToUI(msg.role, msg.parts[0].text, false, false);
            });

            renderHistoryList();
            if (window.innerWidth <= 768) sidebar.classList.remove('open');
        }

        // --- Markdown & Typing ---
        function formatMarkdown(text) {
            let html = text;
            html = html.replace(/```(\w+)?\n([\s\S]*?)```/g, (match, lang, code) => {
                const language = lang || 'code';
                const randomId = 'code-' + Math.random().toString(36).substr(2, 9);
                const escapedCode = code.replace(/</g, '&lt;').replace(/>/g, '&gt;');
                return `
                    <div class="code-block-wrapper">
                        <div class="code-header">
                            <div style="display:flex; align-items:center; gap:8px;">
                                <div class="code-dots">
                                    <div class="dot red"></div>
                                    <div class="dot yellow"></div>
                                    <div class="dot green"></div>
                                </div>
                                <span class="language-label">${language}</span>
                            </div>
                            <button class="copy-btn" onclick="copyCode('${randomId}')">
                                <ion-icon name="copy-outline"></ion-icon> Copy
                            </button>
                        </div>
                        <pre><code id="${randomId}">${escapedCode}</code></pre>
                    </div>
                `;
            });
            html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
            html = html.replace(/^## (.*$)/gim, '<h3>$1</h3>');
            html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
            html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
            html = html.replace(/^\s*-\s+(.*)/gm, '<li>$1</li>');
            html = html.replace(/\n/g, '<br>');
            return html;
        }

        window.copyCode = (id) => {
            const codeText = document.getElementById(id).innerText;
            navigator.clipboard.writeText(codeText).then(() => {
                const btn = document.querySelector(`button[onclick="copyCode('${id}')"]`);
                if (btn) {
                    btn.innerHTML = '<ion-icon name="checkmark-outline"></ion-icon> Copied';
                    setTimeout(() => {
                        btn.innerHTML = '<ion-icon name="copy-outline"></ion-icon> Copy';
                    }, 2000);
                }
            });
        };

        function typeText(element, text) {
            const formattedHtml = formatMarkdown(text);
            element.innerHTML = '';
            let i = 0;
            const speed = 5;
            const stride = 5;

            function typeWriter() {
                if (i < formattedHtml.length) {
                    let loops = 0;
                    while (loops < stride && i < formattedHtml.length) {
                        let char = formattedHtml.charAt(i);
                        if (char === '<') {
                            let tagEnd = formattedHtml.indexOf('>', i);
                            if (tagEnd !== -1) {
                                element.innerHTML += formattedHtml.substring(i, tagEnd + 1);
                                i = tagEnd + 1;
                                loops = stride;
                            } else {
                                element.innerHTML += char;
                                i++;
                                loops++;
                            }
                        } else {
                            element.innerHTML += char;
                            i++;
                            loops++;
                        }
                    }

                    if (chatContainer) chatContainer.scrollTop = chatContainer.scrollHeight;
                    setTimeout(typeWriter, speed);
                }
            }
            typeWriter();
        }

        // --- TTS Logic ---
        let currentUtterance = null;

        window.toggleSpeech = (text, btnId) => {
            const btn = document.getElementById(btnId);

            if (currentUtterance && window.speechSynthesis.speaking) {
                window.speechSynthesis.cancel();
                if (currentUtterance.btnId === btnId) {
                    btn.name = "volume-high-outline";
                    currentUtterance = null;
                    return;
                }
            }

            // Clean text for speech (remove markdown symbols roughly)
            const cleanText = text.replace(/[*#`]/g, '');
            const utterance = new SpeechSynthesisUtterance(cleanText);
            utterance.lang = 'ar-SA'; // Default to Arabic

            // Try to find a good Arabic voice
            const voices = window.speechSynthesis.getVoices();
            const arVoice = voices.find(v => v.lang.includes('ar'));
            if (arVoice) utterance.voice = arVoice;

            utterance.onend = () => {
                btn.name = "volume-high-outline";
                currentUtterance = null;
            };

            btn.name = "stop-circle-outline";
            utterance.btnId = btnId;
            currentUtterance = utterance;
            window.speechSynthesis.speak(utterance);
        };

        function appendMessageToUI(role, text, isNew = true, animate = true) {
            const msgDiv = document.createElement('div');
            msgDiv.className = `message ${role === 'user' ? 'user-msg' : 'ai-msg'}`;
            const avatar = role === 'user' ? '👤' : '<ion-icon name="sparkles"></ion-icon>';

            msgDiv.innerHTML = `
                <div class="avatar-icon">${avatar}</div>
                <div class="message-content"></div>
            `;
            chatContainer.appendChild(msgDiv);
            const contentDiv = msgDiv.querySelector('.message-content');

            if (role === 'model' && animate && isNew) {
                typeText(contentDiv, text);
            } else {
                contentDiv.innerHTML = formatMarkdown(text);
                chatContainer.scrollTop = chatContainer.scrollHeight;
            }
        }


        // --- Core Send Function ---

        // Helper to get latest key
        function getCurrentApiKey() {
            // Prioritize the key currently visible in the settings input (User Experience)
            if (modalApiKey && modalApiKey.value && modalApiKey.value.trim().length > 20) {
                return modalApiKey.value.trim();
            }
            return localStorage.getItem('nexai_api_key') || FALLBACK_KEY;
        }

        async function sendMessage() {
            const API_KEY = getCurrentApiKey();
            const topic = topicInput.value.trim();
            if (!topic) return;

            // Session Logic
            let session = null;
            if (!currentSessionId) {
                session = createNewSession(topic);
            } else {
                session = allSessions.find(s => s.id === currentSessionId);
                session.timestamp = Date.now();
            }

            topicInput.value = '';
            topicInput.style.height = 'auto';
            generateBtn.classList.remove('active');
            generateBtn.disabled = true;
            emptyState.style.display = 'none';
            chatContainer.classList.remove('hidden');
            chatContainer.style.overflowY = 'auto';

            appendMessageToUI('user', topic, false);

            // Scroll to show the new message with a little breathing room at the bottom
            setTimeout(() => {
                chatContainer.scrollTop = chatContainer.scrollHeight + 50;
            }, 10);

            const userMsgObj = { role: "user", parts: [{ text: topic }] };
            // Safe Save
            try {
                session.messages.push(userMsgObj);
                saveSessions();
            } catch (e) {
                console.warn("Storage Full - Session not saved:", e);
                // Optional: Alert user roughly once per session to avoid spam
                if (!window.quotaWarningShown) {
                    alert("ذاكرة المتصفح ممتلئة! قد لا يتم حفظ المحادثات القديمة. يرجى مسح السجل من الإعدادات.");
                    window.quotaWarningShown = true;
                }
            }

            // UI Loading Indicator
            const loadingId = 'loading-' + Date.now();
            const loadingDiv = document.createElement('div');
            loadingDiv.className = 'message ai-msg loading-msg';
            loadingDiv.id = loadingId;
            loadingDiv.innerHTML = `
                <div class="avatar-icon"><ion-icon name="sparkles"></ion-icon></div>
                <div class="message-content">
                    <span class="typing-indicator">
                        <span>.</span><span>.</span><span>.</span>
                    </span>
                </div>
            `;
            chatContainer.appendChild(loadingDiv);
            chatContainer.scrollTop = chatContainer.scrollHeight;

            // Models to try in order
            // Models to try in order (Prioritizing Stable Flash for Reliability)
            const MODELS_TO_TRY = ["gemini-1.5-flash", "gemini-1.5-pro", "gemini-2.0-flash-exp"];

            let success = false;
            let finalErrorMsg = "";

            for (const model of MODELS_TO_TRY) {
                try {
                    // Attempting model...
                    let apiContents = [...session.messages];
                    const systemInst = localStorage.getItem('nexai_system_instruction');

                    if (systemInst) {
                        apiContents.unshift({ role: "user", parts: [{ text: `System Instruction: ${systemInst}` }] });
                        apiContents.unshift({ role: "model", parts: [{ text: "Understood." }] });
                    }

                    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ contents: apiContents })
                    });

                    const result = await response.json();

                    if (result.error) {
                        throw new Error(`${result.error.code || 'ERR'} - ${result.error.message}`);
                    }

                    if (!result.candidates || result.candidates.length === 0) {
                        throw new Error("No response candidates returned.");
                    }

                    const finalResultText = result.candidates[0].content.parts[0].text;

                    // Remove Loading Indicator
                    const loader = document.getElementById(loadingId);
                    if (loader) loader.remove();

                    const aiMsgObj = { role: "model", parts: [{ text: finalResultText }] };
                    try {
                        session.messages.push(aiMsgObj);
                        saveSessions();
                    } catch (e) {
                        console.warn("Storage Full (AI Msg):", e);
                    }

                    appendMessageToUI('model', finalResultText, true);
                    success = true;
                    break; // Exit loop on success

                } catch (error) {
                    console.warn(`${model} failed:`, error);
                    finalErrorMsg = `${model}: ${error.message}`;
                    // Continue to next model...
                }
            }

            if (!success) {
                // Auto-Discovery Fallback: Fetch available models and try the first one
                try {
                    // Attempting Auto-Discovery...
                    const listResp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`);
                    const listData = await listResp.json();

                    if (listData.models) {
                        const availableModel = listData.models.find(m =>
                            m.supportedGenerationMethods &&
                            m.supportedGenerationMethods.includes("generateContent")
                        );

                        if (availableModel) {
                            const modelName = availableModel.name.replace('models/', '');
                            // Found valid model

                            // Retry with discovered model
                            let apiContents = [...session.messages];
                            const systemInst = localStorage.getItem('nexai_system_instruction');
                            if (systemInst) {
                                apiContents.unshift({ role: "user", parts: [{ text: `System Instruction: ${systemInst}` }] });
                                apiContents.unshift({ role: "model", parts: [{ text: "Understood." }] });
                            }

                            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${API_KEY}`, {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ contents: apiContents })
                            });

                            const result = await response.json();
                            if (result.candidates && result.candidates.length > 0) {
                                const finalResultText = result.candidates[0].content.parts[0].text;
                                const loader = document.getElementById(loadingId);
                                if (loader) loader.remove();

                                const aiMsgObj = { role: "model", parts: [{ text: finalResultText }] };
                                session.messages.push(aiMsgObj);
                                saveSessions();
                                appendMessageToUI('model', finalResultText, true);

                                // Notify user of success
                                appendMessageToUI('model', `ℹ️ *تم إصلاح الاتصال تلقائياً باستخدام الموديل: ${modelName}*`, false);

                                // Exit function successfully
                                generateBtn.disabled = false;
                                if (topicInput.value.trim().length > 0) generateBtn.classList.add('active');
                                return;
                            }
                        }
                    }
                } catch (discoveryError) {
                    console.error("Auto-Discovery Failed:", discoveryError);
                    finalErrorMsg += ` | Auto-Disc Error: ${discoveryError.message}`;
                }

                // If Auto-Discovery also fails (or no models found), Show Error
                const loader = document.getElementById(loadingId);
                if (loader) loader.remove();

                let userFriendlyMsg = `⚠️ فشلت جميع الموديلات.`;
                if (finalErrorMsg.includes("429")) userFriendlyMsg = "⏳ السيرفر مشغول (Quota Exceeded). حاول بعد دقيقة.";
                if (finalErrorMsg.includes("403")) userFriendlyMsg = "❌ مفتاح API غير صالح أو محظور.";

                const isFallback = API_KEY === FALLBACK_KEY;
                if (isFallback) {
                    userFriendlyMsg += "\n⚠️ أنت تستخدم المفتاح التجريبي. يرجى استخدام مفتاح خاص بك لضمان العمل.";
                }

                appendMessageToUI('model', `${userFriendlyMsg} (${finalErrorMsg})`, true);
            }

            // Re-enable input
            generateBtn.disabled = false;
            if (topicInput.value.trim().length > 0) generateBtn.classList.add('active');
        }

        generateBtn.addEventListener('click', sendMessage);

        // Fix: Enable button when typing
        topicInput.addEventListener('input', function () {
            const hasText = this.value.trim().length > 0;
            generateBtn.disabled = !hasText;
            if (hasText) generateBtn.classList.add('active');
            else generateBtn.classList.remove('active');

            this.style.height = 'auto';
            this.style.height = (this.scrollHeight) + 'px';
        });

        topicInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (!generateBtn.disabled) sendMessage();
            }
        });

        // Init
        loadSessions();
        loadSettings();

        // --- Suggestions Logic ---
        loadSuggestions();

        if (newChatBtn) {
            newChatBtn.addEventListener('click', () => {
                currentSessionId = null;
                chatContainer.innerHTML = '';
                chatContainer.classList.add('hidden');
                document.getElementById('emptyState').style.display = 'flex';
                topicInput.value = '';

                loadSuggestions(); // Refresh

                document.querySelectorAll('.history-item').forEach(item => {
                    item.classList.remove('active');
                });
            });
        }

        function loadSuggestions() {
            const suggestionGrid = document.getElementById('suggestionGrid');
            if (!suggestionGrid) return;

            const suggestionsPool = [
                { icon: 'code-slash-outline', title: 'سؤال برمجي', text: 'ساعدني في تصحيح كود Python أو شرح مفهوم معقد.' },
                { icon: 'bulb-outline', title: 'فكرة مشروع', text: 'اقترح لي فكرة تطبيق SaaS مبتكرة تستهدف السوق المحلي.' },
                { icon: 'color-palette-outline', title: 'تصميم واجهة', text: 'أعطني أفكاراً لاختيار لوحات ألوان لتطبيق مودرن.' },
                { icon: 'flask-outline', title: 'شرح علمي', text: 'اشرح لي ميكانيكا الكم بأسلوب مبسط لطفل.' },
                { icon: 'airplane-outline', title: 'خطة سفر', text: 'خطط لي رحلة لمدة أسبوع إلى اليابان بميزانية متوسطة.' },
                { icon: 'restaurant-outline', title: 'وصفة طعام', text: 'اقترح وصفة عشاء صحية وسريعة التحضير.' },
                { icon: 'mail-outline', title: 'كتابة ايميل', text: 'صغ لي ايميل رسمي لطلب تدريب في شركة تقنية.' },
                { icon: 'fitness-outline', title: 'جدول تمارين', text: 'صمم لي جدول تمارين للمبتدئين في المنزل.' },
                { icon: 'book-outline', title: 'ملخص كتاب', text: 'لخص لي أهم النقاط في كتاب "العادات الذرية".' },
                { icon: 'game-controller-outline', title: 'قصة تفاعلية', text: 'لنلعب لعبة تقمص أدوار نصية في عالم خيالي.' },
                { icon: 'language-outline', title: 'تعلم لغة', text: 'علمني 5 عبارات شائعة في اللغة الإسبانية.' },
                { icon: 'briefcase-outline', title: 'نصيحة مهنية', text: 'كيف أستعد لمقابلة عمل في مجال الذكاء الاصطناعي؟' }
            ];

            const shuffled = suggestionsPool.sort(() => 0.5 - Math.random());
            const selected = shuffled.slice(0, 4);

            let html = '';
            selected.forEach(item => {
                html += `
                    <div class="suggestion-card" onclick="useSuggestion('${item.text}')">
                        <ion-icon name="${item.icon}"></ion-icon>
                        <h3>${item.title}</h3>
                        <p>${item.text}</p>
                    </div>
                `;
            });

            suggestionGrid.innerHTML = html;
        }

        window.useSuggestion = function (text) {
            const topicInput = document.getElementById('topicInput');
            if (topicInput) {
                topicInput.value = text;
                topicInput.focus();
                sendMessage();
            }
        };
    }
});
