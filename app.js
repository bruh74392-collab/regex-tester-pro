// App State
let state = {
  pattern: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}',
  flags: 'g',
  testString: '',
  activeTab: 'js'
};

// DOM Elements
const inpPattern = document.getElementById('inp-pattern');
const flagsIndicator = document.getElementById('flags-indicator');
const flagChks = document.querySelectorAll('.flag-chk');
const regexError = document.getElementById('regex-error');

const textInput = document.getElementById('text-input');
const highlightBackdrop = document.getElementById('highlight-backdrop');

const badgeMatchCount = document.getElementById('badge-match-count');
const statsViewport = document.getElementById('stats-viewport');
const statsBody = document.getElementById('stats-body');

const codeOutput = document.getElementById('code-output');
const btnCopy = document.getElementById('btn-copy');
const tabBtns = document.querySelectorAll('.tab-btn');
const btnLoadSample = document.getElementById('btn-load-sample');

const copyToast = document.getElementById('copy-toast');
const githubLink = document.getElementById('github-link');

// Set GitHub Link dynamically
if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
  const parts = window.location.pathname.split('/');
  if (parts.length >= 2) {
    const repoName = parts[1];
    githubLink.href = `https://github.com/${window.location.hostname.split('.')[0]}/${repoName}`;
  }
}

// Preset test text
const SAMPLE_TEXT = `Hello, you can contact me at dev@collab.io or support@starfarming.org.
For sales queries, write to sales@antigravity.com.
Invalid emails like test@com or @google.com will not match our regex pattern!`;

// Initialize
initListeners();

function initListeners() {
  inpPattern.addEventListener('input', (e) => {
    state.pattern = e.target.value;
    runRegexEvaluator();
  });

  flagChks.forEach(chk => {
    chk.addEventListener('change', () => {
      // Re-compile flag string
      const activeFlags = [];
      flagChks.forEach(c => {
        if (c.checked) activeFlags.push(c.value);
      });
      state.flags = activeFlags.join('');
      flagsIndicator.textContent = state.flags;
      runRegexEvaluator();
    });
  });

  textInput.addEventListener('input', (e) => {
    state.testString = e.target.value;
    runRegexEvaluator();
  });

  btnLoadSample.addEventListener('click', () => {
    textInput.value = SAMPLE_TEXT;
    state.testString = SAMPLE_TEXT;
    runRegexEvaluator();
  });

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.activeTab = btn.dataset.tab;
      compileSnippet();
    });
  });

  btnCopy.addEventListener('click', copySnippetCode);

  // Load defaults
  textInput.value = SAMPLE_TEXT;
  state.testString = SAMPLE_TEXT;
  runRegexEvaluator();
}

// Regex Evaluation pipeline
function runRegexEvaluator() {
  regexError.classList.add('hidden');
  statsViewport.classList.add('hidden');
  
  if (!state.pattern || !state.testString) {
    highlightBackdrop.innerHTML = escapeHtml(state.testString);
    badgeMatchCount.textContent = '0 matches found';
    compileSnippet();
    return;
  }
  
  let regex = null;
  
  // 1. Compile RegExp
  try {
    regex = new RegExp(state.pattern, state.flags);
  } catch (err) {
    regexError.textContent = `Syntax Error: ${err.message}`;
    regexError.classList.remove('hidden');
    highlightBackdrop.innerHTML = escapeHtml(state.testString);
    badgeMatchCount.textContent = '0 matches found';
    return;
  }
  
  // 2. Match evaluation
  let matches = [];
  try {
    if (state.flags.includes('g')) {
      matches = [...state.testString.matchAll(regex)];
    } else {
      const match = state.testString.match(regex);
      if (match) matches.push(match);
    }
  } catch (err) {
    console.error(err);
  }
  
  // 3. Highlight spans creation
  renderHighlightedBackdrop(matches);
  
  // 4. Analysis table render
  renderAnalysisStatsTable(matches);
  
  // 5. Code generator sync
  compileSnippet();
}

// Render highlighted visual matches overlays securely
function renderHighlightedBackdrop(matches) {
  let rawText = state.testString;
  let offset = 0;
  let html = '';
  
  // Sort matches by index asc
  const sortedMatches = [...matches].sort((a, b) => a.index - b.index);
  
  sortedMatches.forEach(match => {
    const idx = match.index;
    const val = match[0];
    
    // Add text preceding match segment
    html += escapeHtml(rawText.substring(offset, idx));
    
    // Add highlighted match segment
    html += `<span class="regex-match-highlight">${escapeHtml(val)}</span>`;
    
    offset = idx + val.length;
  });
  
  // Add remaining trailing segments
  html += escapeHtml(rawText.substring(offset));
  
  highlightBackdrop.innerHTML = html;
  badgeMatchCount.textContent = `${matches.length} match(es) found`;
}

function renderAnalysisStatsTable(matches) {
  statsBody.innerHTML = '';
  
  if (matches.length === 0) {
    statsViewport.classList.add('hidden');
    return;
  }
  
  matches.forEach(match => {
    const val = match[0];
    const startIdx = match.index;
    const endIdx = startIdx + val.length;
    
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><code>${escapeHtml(val)}</code></td>
      <td style="color: var(--text-secondary); font-size: 0.75rem;">[${startIdx}, ${endIdx}]</td>
    `;
    statsBody.appendChild(tr);
  });
  
  statsViewport.classList.remove('hidden');
}

// Code Exporter
function compileSnippet() {
  if (state.activeTab === 'js') {
    codeOutput.textContent = `// JavaScript Regex Integration
const pattern = /${state.pattern}/${state.flags};
const text = "${state.testString.replace(/"/g, '\\"').replace(/\n/g, '\\n')}";

${state.flags.includes('g') ? `const matches = [...text.matchAll(pattern)];
matches.forEach(match => {
  console.log("Match:", match[0], "Index:", match.index);
});` : `const match = text.match(pattern);
if (match) {
  console.log("Match:", match[0], "Index:", match.index);
}`}`;
  } else {
    codeOutput.textContent = `# Python Regex Integration
import re

pattern = re.compile(r"${state.pattern}")
text = """${state.testString}"""

matches = pattern.finditer(text)
for match in matches:
    print(f"Match: {match.group()} at Index: {match.start()}")`;
  }
}

// Copy Code
function copySnippetCode() {
  const code = codeOutput.textContent;
  if (code && !code.startsWith('Gen')) {
    navigator.clipboard.writeText(code).then(() => {
      copyToast.classList.add('show');
      setTimeout(() => {
        copyToast.classList.remove('show');
      }, 2500);
    });
  }
}

// Escape strings utility
function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
