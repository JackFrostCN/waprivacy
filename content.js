// State
let isExtensionEnabled = true;
const unlockedChats = new Set();

chrome.storage.local.get(['blurEnabled'], (result) => {
    isExtensionEnabled = result.blurEnabled !== false;
    updateBodyClass();
});

chrome.storage.onChanged.addListener((changes) => {
    if (changes.blurEnabled) {
        isExtensionEnabled = changes.blurEnabled.newValue;
        updateBodyClass();
    }
});

function updateBodyClass() {
    if (isExtensionEnabled) {
        document.body.classList.add('wa-privacy-enabled');
    } else {
        document.body.classList.remove('wa-privacy-enabled');
    }
}

function extractContactName(container) {
    if (!container) return null;
    const elements = container.querySelectorAll('[dir="auto"][title]');
    for (let el of elements) {
        const title = el.getAttribute('title');
        if (title && title.trim().length > 0) return title.trim();
    }
    const titleElements = container.querySelectorAll('[title]');
    for (let el of titleElements) {
        const title = el.getAttribute('title');
        if (title && title.trim().length > 0) return title.trim();
    }
    return null;
}

function injectToggleButtons() {
    if (!isExtensionEnabled) return;
    
    // Only target the left sidebar chat list items
    const chatItems = document.querySelectorAll('#pane-side div[role="listitem"], #pane-side div[role="row"], #pane-side div[data-testid="cell-frame-container"]');
    
    chatItems.forEach(item => {
        // Prevent duplicate buttons by only processing the outermost container
        if (item.parentElement && item.parentElement.closest('.wa-privacy-processed')) return;
        
        item.classList.add('wa-privacy-processed');
        
        const chatId = extractContactName(item);
        if (!chatId) return; 
        
        // Restore class if it was unlocked
        const isCurrentlyUnlocked = unlockedChats.has(chatId);
        if (isCurrentlyUnlocked) {
            item.classList.add('wa-privacy-unblurred');
        } else {
            item.classList.remove('wa-privacy-unblurred');
        }
        
        let btn = item.querySelector('.wa-privacy-left-btn');
        if (!btn) {
            btn = document.createElement('button');
            btn.className = 'wa-privacy-toggle-btn wa-privacy-left-btn';
            btn.title = 'Toggle Blur Lock';
            
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                e.preventDefault();
                
                if (unlockedChats.has(chatId)) {
                    unlockedChats.delete(chatId);
                    item.classList.remove('wa-privacy-unblurred');
                    btn.innerText = 'Unlock';
                } else {
                    unlockedChats.add(chatId);
                    item.classList.add('wa-privacy-unblurred');
                    btn.innerText = 'Lock';
                }
            });
            
            item.appendChild(btn);
        }
        
        btn.innerText = isCurrentlyUnlocked ? 'Lock' : 'Unlock';
    });
}

// Throttle injection to prevent performance issues
let isInjecting = false;
function scheduleInject() {
    if (isInjecting) return;
    isInjecting = true;
    setTimeout(() => {
        injectToggleButtons();
        isInjecting = false;
    }, 250); // Run at most once every 250ms
}

// Observe changes and inject buttons
const observer = new MutationObserver(scheduleInject);
observer.observe(document.body, { childList: true, subtree: true });

// Fallback interval
setInterval(scheduleInject, 2000);
