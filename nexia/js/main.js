import { sendMessageToGemini } from './api.js';

// State
let conversationHistory = [];
let currentChatId = Date.now();
let chats = JSON.parse(localStorage.getItem('nexia_chats')) || [];
let apiKey = localStorage.getItem('nexia_api_key') || '';
let selectedImage = null;

// DOM Elements
const messagesContainer = document.getElementById('messages-container');
const promptInput = document.getElementById('prompt-input');
const sendBtn = document.getElementById('send-btn');
const attachBtn = document.getElementById('attach-btn');
const imageInput = document.getElementById('image-input');
const settingsBtn = document.getElementById('settings-btn');
const settingsModal = document.getElementById('settings-modal');
const closeModalBtn = document.querySelector('.close-modal-btn');
const saveSettingsBtn = document.getElementById('save-settings-btn');
const apiKeyInput = document.getElementById('api-key-input');
const toast = document.getElementById('toast');
const inputWrapper = document.querySelector('.input-wrapper');
const newChatBtn = document.getElementById('new-chat-btn');
const mobileMenuBtn = document.getElementById('mobile-menu-btn');
const sidebar = document.getElementById('sidebar');

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    loadChatHistory();
    apiKeyInput.value = apiKey;

    if (!apiKey) {
        openSettings();
    }

    // Auto-resize textarea
    promptInput.addEventListener('input', function () {
        this.style.height = 'auto';
        this.style.height = (this.scrollHeight) + 'px';
        if (this.value.trim().length > 0) {
            sendBtn.disabled = false;
        } else {
            sendBtn.disabled = true;
        }
    });

    // Enter to send
    promptInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    });
});

// Event Listeners
sendBtn.addEventListener('click', handleSend);

attachBtn.addEventListener('click', () => imageInput.click());

imageInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files[0]) {
        selectedImage = e.target.files[0];

        // Remove existing preview if any
        const existingPreview = document.querySelector('.image-preview');
        if (existingPreview) existingPreview.remove();

        const reader = new FileReader();
        reader.onload = (e) => {
            const preview = document.createElement('div');
            preview.className = 'image-preview';
            preview.innerHTML = `
                <img src="${e.target.result}" alt="Preview">
                <div class="remove-img-btn"><i data-lucide="x" style="width:12px"></i></div>
            `;
            inputWrapper.insertBefore(preview, promptInput);

            preview.querySelector('.remove-img-btn').addEventListener('click', () => {
                preview.remove();
                selectedImage = null;
                imageInput.value = '';
            });
            lucide.createIcons();
        };
        reader.readAsDataURL(selectedImage);
    }
});

settingsBtn.addEventListener('click', openSettings);
closeModalBtn.addEventListener('click', closeSettings);
settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) closeSettings();
});

saveSettingsBtn.addEventListener('click', () => {
    const key = apiKeyInput.value.trim();
    if (key) {
        apiKey = key;
        localStorage.setItem('nexia_api_key', apiKey);
        showToast('API Key Saved');
        closeSettings();
    }
});

newChatBtn.addEventListener('click', () => {
    currentChatId = Date.now();
    conversationHistory = [];
    messagesContainer.innerHTML = '';

    // Add Welcome Message
    appendMessage('ai', "Hello! I'm **Nexia**. How can I help you realize your ideas to life today?");

    // Close sidebar on mobile
    sidebar.classList.remove('open');
});

mobileMenuBtn.addEventListener('click', () => {
    sidebar.classList.toggle('open');
});

// Logic
async function handleSend() {
    const text = promptInput.value.trim();
    if ((!text && !selectedImage) || !apiKey) return;

    // UI Updates
    promptInput.value = '';
    promptInput.style.height = 'auto';
    sendBtn.disabled = true;

    const existingPreview = document.querySelector('.image-preview');
    if (existingPreview) existingPreview.remove();

    // Add User Message
    appendMessage('user', text); // TODO: Handle image display in chat ??

    // Prepare history for API
    const historyForApi = conversationHistory.map(msg => ({
        role: msg.role === 'ai' ? 'model' : 'user',
        parts: [{ text: msg.content }]
    }));

    // Placeholder for AI thinking
    const loadingId = appendLoadingMessage();

    try {
        let fullResponse = "";

        // Call API
        const stream = await sendMessageToGemini(apiKey, historyForApi, text, selectedImage);

        // Remove loading state, create real message container
        removeMessage(loadingId);
        const responseId = appendMessage('ai', '');
        const responseElement = document.getElementById(responseId).querySelector('.message-content');

        for await (const chunk of stream) {
            const chunkText = chunk.text();
            fullResponse += chunkText;
            responseElement.innerHTML = marked.parse(fullResponse);
            // Re-highlight code blocks
            responseElement.querySelectorAll('pre code').forEach((block) => {
                hljs.highlightElement(block);
            });
            scrollToBottom();
        }

        // Add to history
        conversationHistory.push({ role: 'user', content: text });
        conversationHistory.push({ role: 'ai', content: fullResponse });

        // Save chat to local storage (basic implementation)
        saveCurrentChat(text);

    } catch (error) {
        removeMessage(loadingId);
        appendMessage('ai', `**Error:** ${error.message}. Please check your API Key in settings.`);
    } finally {
        selectedImage = null;
        imageInput.value = '';
    }
}

function appendMessage(role, content) {
    const id = 'msg-' + Date.now();
    const div = document.createElement('div');
    div.className = `message ${role}-message`;
    div.id = id;

    const avatarIcon = role === 'ai' ? 'bot' : 'user';
    const avatarClass = role === 'ai' ? 'ai-avatar' : 'user-avatar'; // user-avatar not defined in css, needs fallback or definition

    // For user avatar, we can just use a generic icon or style it
    const avatarHtml = `<div class="avatar ${avatarClass}"><i data-lucide="${avatarIcon}"></i></div>`;

    div.innerHTML = `
        ${role === 'ai' ? avatarHtml : ''}
        <div class="message-content">${marked.parse(content)}</div>
        ${role === 'user' ? avatarHtml : ''}
    `;

    messagesContainer.appendChild(div);
    lucide.createIcons();
    scrollToBottom();

    // Highlight if there is code (e.g. welcome message could have code?)
    div.querySelectorAll('pre code').forEach((block) => {
        hljs.highlightElement(block);
    });

    return id;
}

function appendLoadingMessage() {
    const id = 'loading-' + Date.now();
    const div = document.createElement('div');
    div.className = 'message ai-message';
    div.id = id;
    div.innerHTML = `
        <div class="avatar ai-avatar"><i data-lucide="bot"></i></div>
        <div class="message-content">
            <div style="display: flex; gap: 4px; padding: 10px 0;">
                <span class="dot" style="animation: bounce 1s infinite 0s">.</span>
                <span class="dot" style="animation: bounce 1s infinite 0.2s">.</span>
                <span class="dot" style="animation: bounce 1s infinite 0.4s">.</span>
            </div>
        </div>
    `;
    messagesContainer.appendChild(div);
    lucide.createIcons();
    scrollToBottom();
    return id;
}

function removeMessage(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
}

function scrollToBottom() {
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function openSettings() {
    settingsModal.classList.add('open');
}

function closeSettings() {
    settingsModal.classList.remove('open');
}

function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

function loadChatHistory() {
    const historyList = document.getElementById('history-list');
    historyList.innerHTML = '';

    chats.forEach(chat => {
        const div = document.createElement('div');
        div.className = `history-item ${chat.id === currentChatId ? 'active' : ''}`;
        div.innerHTML = `<i data-lucide="message-square"></i><span>${chat.title}</span>`;
        div.addEventListener('click', () => loadChat(chat.id));
        historyList.appendChild(div);
    });
    lucide.createIcons();
}

function saveCurrentChat(firstMessage) {
    const existingChat = chats.find(c => c.id === currentChatId);
    if (!existingChat) {
        // Create title from first message (truncate)
        const title = firstMessage.substring(0, 30) + (firstMessage.length > 30 ? '...' : '');
        const newChat = { id: currentChatId, title, messages: conversationHistory };
        chats.unshift(newChat);
    } else {
        existingChat.messages = conversationHistory;
        // Move to top
        chats = chats.filter(c => c.id !== currentChatId);
        chats.unshift(existingChat);
    }

    localStorage.setItem('nexia_chats', JSON.stringify(chats));
    loadChatHistory();
}

function loadChat(id) {
    const chat = chats.find(c => c.id === id);
    if (!chat) return;

    currentChatId = chat.id;
    conversationHistory = chat.messages || [];
    messagesContainer.innerHTML = '';

    // Re-render messages
    conversationHistory.forEach(msg => {
        appendMessage(msg.role, msg.content);
    });

    loadChatHistory(); // Update active state
    if (window.innerWidth <= 768) {
        sidebar.classList.remove('open');
    }
}
