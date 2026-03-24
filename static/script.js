document.addEventListener('DOMContentLoaded', () => {
    // Theme logic
    const themeBtn = document.getElementById('theme-btn');
    const body = document.documentElement;
    
    if (localStorage.getItem('theme') === 'dark' || (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        body.setAttribute('data-theme', 'dark');
        themeBtn.innerHTML = '<i class="fas fa-sun"></i>';
    }

    themeBtn.addEventListener('click', () => {
        if (body.getAttribute('data-theme') === 'dark') {
            body.removeAttribute('data-theme');
            localStorage.setItem('theme', 'light');
            themeBtn.innerHTML = '<i class="fas fa-moon"></i>';
        } else {
            body.setAttribute('data-theme', 'dark');
            localStorage.setItem('theme', 'dark');
            themeBtn.innerHTML = '<i class="fas fa-sun"></i>';
        }
    });

    // Tab logic
    const tabs = document.querySelectorAll('.tab');
    const tabContents = document.querySelectorAll('.tab-content');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tabContents.forEach(c => c.classList.add('hidden'));
            
            tab.classList.add('active');
            document.getElementById(`${tab.dataset.tab}-tab`).classList.remove('hidden');
        });
    });

    // Word Count
    const textInput = document.getElementById('text-input');
    const wordCount = document.getElementById('word-count');
    
    textInput.addEventListener('input', () => {
        const text = textInput.value.trim();
        const words = text ? text.split(/\s+/).length : 0;
        wordCount.textContent = `${words} words`;
    });

    // Add visual feedback for short text check
    const checkBtn = document.getElementById('check-btn');
    const resultsPanel = document.getElementById('results-panel');

    // File Drag and Drop
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');
    const fileNameDisplay = document.getElementById('file-name');
    let selectedFile = null;

    dropZone.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            selectedFile = e.target.files[0];
            fileNameDisplay.textContent = selectedFile.name;
        }
    });

    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.add('dragover'), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.remove('dragover'), false);
    });

    dropZone.addEventListener('drop', (e) => {
        let files = e.dataTransfer.files;
        if (files.length > 0) {
            selectedFile = files[0];
            fileNameDisplay.textContent = selectedFile.name;
            fileInput.files = files;
        }
    });

    // API Call
    checkBtn.addEventListener('click', async () => {
        const activeTab = document.querySelector('.tab.active').dataset.tab;
        
        // Reset state
        checkBtn.querySelector('span').textContent = 'Analyzing...';
        checkBtn.disabled = true;
        
        try {
            let formData = new FormData();
            let isJson = false;
            let payload = {};

            if (activeTab === 'text') {
                const text = textInput.value;
                if(text.trim().length < 10) {
                     alert("Please enter a longer text.");
                     resetBtn();
                     return;
                }
                payload = { text: text };
                isJson = true;
            } else if (activeTab === 'file') {
                if (!selectedFile) {
                    alert("Please select a file first.");
                    resetBtn();
                    return;
                }
                formData.append('file', selectedFile);
            }

            const response = await fetch('/api/analyze', {
                method: 'POST',
                headers: isJson ? { 'Content-Type': 'application/json' } : {},
                body: isJson ? JSON.stringify(payload) : formData
            });

            if(!response.ok) {
                 const err = await response.json();
                 throw new Error(err.error || 'Failed to analyze text');
            }

            const data = await response.json();
            displayResults(data);

        } catch (error) {
            alert(error.message);
        } finally {
            resetBtn();
        }
    });
    
    function resetBtn() {
         checkBtn.querySelector('span').textContent = 'Check Authenticity';
         checkBtn.disabled = false;
    }

    function displayResults(data) {
        resultsPanel.classList.remove('hidden');
        
        const aiProb = data.ai_probability;
        const circle = document.getElementById('score-circle-path');
        const percentageText = document.getElementById('ai-percentage');
        
        // Color based on probability
        let color = 'var(--danger)'; // Default to danger (AI)
        if (aiProb < 40) color = 'var(--success)';
        else if (aiProb <= 60) color = 'var(--warning)';

        circle.setAttribute('stroke', color);
        circle.setAttribute('stroke-dasharray', `${aiProb}, 100`);
        percentageText.textContent = `${aiProb}% AI`;
        percentageText.setAttribute('fill', color);

        document.getElementById('result-label').textContent = data.label;
        document.getElementById('result-label').style.color = color;
        
        document.getElementById('confidence-val').textContent = `${data.confidence}%`;
        document.getElementById('confidence-fill').style.width = `${data.confidence}%`;
        
        if(data.metrics) {
            document.getElementById('val-burstiness').textContent = data.metrics.burstiness;
            document.getElementById('val-vocab').textContent = data.metrics.vocab_richness;
        }

        // Highlight sentences
        const highlightBox = document.getElementById('highlighted-text');
        highlightBox.innerHTML = '';
        if (data.sentences) {
            data.sentences.forEach(s => {
                const span = document.createElement('span');
                span.textContent = s.text + ' ';
                if (s.is_suspicious) {
                    span.classList.add('ai-sentence');
                    span.title = s.reason;
                }
                highlightBox.appendChild(span);
            });
        }

        // Suggestions
        const suggestList = document.getElementById('suggestions-list');
        suggestList.innerHTML = '';
        if(data.suggestions) {
            data.suggestions.forEach(s => {
                const li = document.createElement('li');
                li.textContent = s;
                suggestList.appendChild(li);
            });
        }
        
        // Scroll to results
        resultsPanel.scrollIntoView({ behavior: 'smooth' });
    }

    // Modal logic
    const historyToggle = document.getElementById('history-toggle');
    const historyModal = document.getElementById('history-modal');
    const closeHistory = document.getElementById('close-history');
    const historyList = document.getElementById('history-list');

    historyToggle.addEventListener('click', async () => {
        historyModal.classList.remove('hidden');
        historyList.innerHTML = 'Loading...';
        
        try {
            const res = await fetch('/api/history');
            const data = await res.json();
            
            if(data.length === 0) {
                 historyList.innerHTML = '<p>No history found.</p>';
                 return;
            }
            
            historyList.innerHTML = data.map(item => `
                <div class="history-item">
                    <div class="history-meta">
                        <span>${new Date(item.timestamp).toLocaleString()}</span>
                        <strong>${item.label} (${item.ai_probability}% AI)</strong>
                    </div>
                    <div class="history-text">${item.text_snippet}</div>
                </div>
            `).join('');
            
        } catch(e) {
            historyList.innerHTML = 'Error loading history.';
        }
    });

    closeHistory.addEventListener('click', () => historyModal.classList.add('hidden'));

    // PDF Download
    document.getElementById('download-report').addEventListener('click', () => {
        const element = document.getElementById('results-panel');
        html2pdf().from(element).save('AI-Authenticity-Report.pdf');
    });
});
