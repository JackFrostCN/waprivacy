document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.getElementById('blurToggle');
    
    // Load initial state
    chrome.storage.local.get(['blurEnabled'], (result) => {
        // Default to true if not set
        toggle.checked = result.blurEnabled !== false;
    });
    
    // Save state on change
    toggle.addEventListener('change', () => {
        chrome.storage.local.set({ blurEnabled: toggle.checked });
    });
});
