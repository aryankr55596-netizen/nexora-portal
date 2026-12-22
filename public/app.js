'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const STORE = {
  profile: 'nexora_profile_v1', transactions: 'nexora_transactions_v1', startingMoney: 'nexora_starting_money_v1', savingsGoal: 'nexora_savings_goal_v1', notes: 'nexora_notes_v1',
  tasks: 'nexora_tasks_v1', studies: 'nexora_studies_v1', budget: 'nexora_budget_v1',
  theme: 'nexora_theme_v1', activity: 'nexora_activity_v1', chat: 'nexora_chat_v1'
};
const read = (key, fallback) => { try { const value = localStorage.getItem(key); return value === null ? fallback : JSON.parse(value); } catch { return fallback; } };
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(value) || 0);
const dateToday = () => new Date().toISOString().slice(0, 10);
const formatDate = value => value ? new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'No date';
let toastTimer;
function toast(message) {
  const box = $('#toast'); box.textContent = message; box.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => box.classList.remove('show'), 3200);
}
function addActivity(title, detail = '') {
  const activity = read(STORE.activity, []);
  activity.unshift({ id: Date.now(), title, detail, at: new Date().toISOString() });
  write(STORE.activity, activity.slice(0, 12));
  renderActivity();
}
function getProfile() { return read(STORE.profile, { name: 'NEXORA User' }); }
function updateProfileUI() {
  const name = getProfile().name || 'NEXORA User';
  $('#miniName').textContent = name; $('#miniAvatar').textContent = name.trim().charAt(0).toUpperCase() || 'N';
  $('#topAvatar').textContent = name.trim().charAt(0).toUpperCase() || 'N';
  $('#helloName').textContent = name.split(' ')[0] || 'there';
}
function openProfile() { $('#profileName').value = getProfile().name === 'NEXORA User' ? '' : getProfile().name; $('#profileModal').classList.remove('hidden'); }

const features = [
  { key:'finance', icon:'◈', tone:'violet', title:'Finance Manager', desc:'Track your starting money, expenses and savings goals.' },
  { key:'counter', icon:'✳', tone:'green', title:'My Counter', desc:'Ask an AI tutor to explain your doubts.' },
  { key:'snap', icon:'▣', tone:'orange', title:'Snap & Solve', desc:'Capture a question and get an explanation.' },
  { key:'writer', icon:'✎', tone:'blue', title:'AI Writer', desc:'Improve grammar, clarity and writing.' },
  { key:'calculator', icon:'⌗', tone:'violet', title:'Smart Calculator', desc:'Everyday maths and scientific tools.' },
  { key:'notes', icon:'▤', tone:'orange', title:'Notes Manager', desc:'Keep thoughts and study notes together.' },
  { key:'productivity', icon:'✓', tone:'green', title:'Study & Productivity', desc:'Plan study sessions, manage tasks and track progress in one place.' }
];
function featureCard(item, compact = false) {
  return `<a href="#${item.key}" class="${compact ? 'quick-tool' : 'feature-card'}" data-go="${item.key}"><span class="tool-icon tone-${item.tone}">${item.icon}</span><strong>${item.title}</strong><p>${item.desc}</p>${compact ? '' : '<span class="feature-arrow">↗</span>'}</a>`;
}
function renderFeatureAreas() {
  $('#homeFeatureGrid').innerHTML = features.map(item => featureCard(item)).join('');
  $('#quickTools').innerHTML = features.slice(0, 6).map(item => featureCard(item, true)).join('');
}
function renderFAQs() {
  const faqs = [
    ['What is NEXORA?', 'NEXORA is an all-in-one personal workspace for learning, finance tracking, writing, notes and productivity.'],
    ['Does My Counter use real AI?', 'Yes, once a Gemini API key is configured securely on the server. Until then, the interface clearly tells you that AI is not connected.'],
    ['Can Snap & Solve read a photo?', 'It can send a JPEG, PNG or WebP image to a configured image-capable AI model for analysis. Results depend on image clarity and model capability.'],
    ['Where is my information saved?', 'This version stores your personal data in this browser on this device. It does not sync between devices or create cloud accounts.'],
    ['Does NEXORA include payments or subscriptions?', 'No. Payments and subscriptions are intentionally not included in this version.'],
    ['Can AI answers be wrong?', 'Yes. AI may make mistakes, especially with unclear images or complex calculations. Check important answers with a teacher or trusted source.']
  ];
  $('#faqList').innerHTML = faqs.map(([q,a]) => `<div class="faq-item"><div class="faq-question" tabindex="0"><strong>${q}</strong><span>＋</span></div><div class="faq-answer">${a}</div></div>`).join('');
}

const pageNames = { home:'Home', dashboard:'Dashboard', finance:'Finance Manager', counter:'My Counter', snap:'Snap & Solve', writer:'AI Writer', calculator:'Smart Calculator', notes:'Notes Manager', productivity:'Study & Productivity', tasks:'Study & Productivity', planner:'Study & Productivity', about:'About NEXORA' };
function navigate(page) {
  if (!pageNames[page]) page = 'dashboard';
  if (page === 'tasks' || page === 'planner') page = 'productivity';
  $$('.page').forEach(el => el.classList.toggle('active', el.id === `page-${page}`));
  $$('.nav-link[data-page]').forEach(link => link.classList.toggle('active', link.dataset.page === page));
  $('#pageTitle').textContent = pageNames[page];
  $('#sidebar').classList.remove('open');
  if (page === 'dashboard') renderDashboard();
  if (page === 'finance') renderFinance();
  if (page === 'notes') renderNotes();
  if (page === 'productivity') { renderTasks(); renderStudies(); }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function routeFromHash() {
  const page = (location.hash || '#dashboard').slice(1);
  navigate(page);
}

// Dashboard + recent activity
function renderActivity() {
  const entries = read(STORE.activity, []);
  $('#recentActivity').innerHTML = entries.length ? entries.slice(0, 5).map(item => `<div class="activity-item"><span class="activity-dot"></span><div><strong>${esc(item.title)}</strong><small>${esc(item.detail || new Date(item.at).toLocaleString())}</small></div></div>`).join('') : '<div class="empty-state compact">Your recent activity will appear here.</div>';
}
function ensureStudentFinanceData() {
  // Preserve an earlier opening-balance setting or convert old income entries into starting money once.
  if (localStorage.getItem(STORE.startingMoney) === null) {
    const oldOpening = localStorage.getItem('nexoraOpeningBalance');
    if (oldOpening !== null) {
      let parsed = 0;
      try { parsed = Number(JSON.parse(oldOpening)); } catch { parsed = 0; }
      write(STORE.startingMoney, Number.isFinite(parsed) && parsed >= 0 ? parsed : 0);
    } else {
      const oldTransactions = read(STORE.transactions, []);
      const oldIncome = oldTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
      write(STORE.startingMoney, oldIncome);
    }
  }
  // This student-focused version records expenses only. Keep expenses and remove obsolete income entries.
  const saved = read(STORE.transactions, []);
  if (saved.some(t => t.type !== 'expense')) write(STORE.transactions, saved.filter(t => t.type === 'expense'));
}
function getFinanceTotals() {
  ensureStudentFinanceData();
  const transactions = read(STORE.transactions, []).filter(t => t.type === 'expense');
  const startingMoney = Math.max(0, Number(read(STORE.startingMoney, 0)) || 0);
  const expenses = transactions.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const monthKey = dateToday().slice(0, 7);
  const monthExpenses = transactions.filter(t => (t.date || '').slice(0, 7) === monthKey).reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  return { transactions, startingMoney, expenses, balance: startingMoney - expenses, monthExpenses };
}
function renderDashboard() {
  const tasks = read(STORE.tasks, []), notes = read(STORE.notes, []), studies = read(STORE.studies, []);
  $('#dashBalance').textContent = money(getFinanceTotals().balance);
  $('#dashTasks').textContent = tasks.filter(t => t.done).length;
  $('#dashTasksSub').textContent = `${tasks.filter(t => !t.done).length} open tasks`;
  $('#dashNotes').textContent = notes.length;
  $('#dashSessions').textContent = studies.length;
  updateProfileUI(); renderActivity();
}
// Student-friendly Finance Manager: starting money minus recorded expenses.
function renderFinance() {
  const { transactions, startingMoney, expenses, balance, monthExpenses } = getFinanceTotals();
  const budget = Number(read(STORE.budget, 0)) || 0;
  const savingsGoal = Number(read(STORE.savingsGoal, 0)) || 0;
  $('#startingMoneyInput').value = startingMoney;
  $('#financeBalance').textContent = money(balance);
  $('#expenseTotal').textContent = money(expenses);
  $('#monthExpenseTotal').textContent = money(monthExpenses);
  $('#monthExpenseCaption').textContent = `${transactions.filter(t => (t.date || '').slice(0,7) === dateToday().slice(0,7)).length} expense entries this month`;
  $('#budgetCaption').textContent = budget > 0 ? `${money(monthExpenses)} spent of ${money(budget)} this month` : 'No monthly limit set';
  $('#monthlySnapshotSpent').textContent = money(monthExpenses);
  $('#monthlySnapshotLimit').textContent = budget > 0 ? money(budget) : 'Not set';
  $('#monthlySnapshotBalance').textContent = money(balance);
  $('#savingsGoalInput').value = savingsGoal || '';
  const goalPercent = savingsGoal > 0 ? Math.max(0, Math.min(100, balance / savingsGoal * 100)) : 0;
  $('#savingsGoalProgress').style.width = `${goalPercent}%`;
  $('#savingsGoalCaption').textContent = savingsGoal > 0 ? `${money(Math.max(0, balance))} of ${money(savingsGoal)} available · ${Math.floor(goalPercent)}% of goal` : 'Set a goal to track your progress.';

  const totals = {};
  transactions.forEach(t => totals[t.category] = (totals[t.category] || 0) + (Number(t.amount) || 0));
  const categories = Object.entries(totals).sort((a,b) => b[1] - a[1]);
  const max = categories[0]?.[1] || 1;
  $('#spendingBreakdown').innerHTML = categories.length ? categories.slice(0,7).map(([category, amount]) => `<div class="breakdown-row"><span>${esc(category)}</span><div class="bar-track"><div class="bar-fill" style="width:${Math.max(3, amount / max * 100)}%"></div></div><strong>${money(amount)}</strong></div>`).join('') : '<div class="empty-state">Add your first expense to see the breakdown.</div>';

  const filter = $('#transactionFilter').value;
  const visible = transactions.filter(t => filter === 'all' || (t.date || '').slice(0,7) === dateToday().slice(0,7)).sort((a,b) => b.createdAt - a.createdAt);
  $('#transactionRows').innerHTML = visible.length ? visible.map(t => `<tr><td><strong>${esc(t.description || t.category)}</strong></td><td>${esc(t.category)}</td><td>${formatDate(t.date)}</td><td class="align-right amount-negative">−${money(t.amount)}</td><td><button class="row-action" data-delete-tx="${t.id}" title="Delete expense" aria-label="Delete expense">×</button></td></tr>`).join('') : '<tr><td colspan="5" class="empty-cell">No expenses in this view. Add one above.</td></tr>';
  renderDashboard();
}
$('#transactionDate').value = dateToday();
$('#transactionForm').addEventListener('submit', event => {
  event.preventDefault();
  const amount = Number($('#transactionAmount').value);
  if (!Number.isFinite(amount) || amount <= 0) return toast('Enter an amount greater than zero.');
  const transactions = read(STORE.transactions, []).filter(t => t.type === 'expense');
  transactions.push({ id: Date.now(), type: 'expense', amount, category: $('#transactionCategory').value, date: $('#transactionDate').value || dateToday(), description: $('#transactionDescription').value.trim(), createdAt: Date.now() });
  write(STORE.transactions, transactions); event.target.reset(); $('#transactionDate').value = dateToday();
  addActivity('Expense recorded', `${money(amount)} · ${$('#transactionCategory').value}`); renderFinance(); toast('Expense saved.');
});
$('#saveStartingMoney').addEventListener('click', () => {
  const amount = Number($('#startingMoneyInput').value);
  if (!Number.isFinite(amount) || amount < 0) return toast('Enter a valid starting amount.');
  write(STORE.startingMoney, amount); renderFinance(); toast('Starting money updated.');
});
$('#saveSavingsGoal').addEventListener('click', () => {
  const amount = Number($('#savingsGoalInput').value);
  if (!Number.isFinite(amount) || amount < 0) return toast('Enter a valid savings goal.');
  write(STORE.savingsGoal, amount); renderFinance(); toast(amount > 0 ? 'Savings goal saved.' : 'Savings goal cleared.');
});
$('#transactionFilter').addEventListener('change', renderFinance);
$('#transactionRows').addEventListener('click', event => {
  const button = event.target.closest('[data-delete-tx]'); if (!button) return;
  const rows = read(STORE.transactions, []).filter(t => String(t.id) !== button.dataset.deleteTx);
  write(STORE.transactions, rows); renderFinance(); toast('Expense deleted.');
});
$('#setBudget').addEventListener('click', () => {
  const current = Number(read(STORE.budget, 0)); const input = prompt('Set your monthly spending limit in rupees:', current || '');
  if (input === null) return; const amount = Number(input);
  if (!Number.isFinite(amount) || amount < 0) return toast('Enter a valid monthly limit.');
  write(STORE.budget, amount); renderFinance(); toast('Monthly spending limit updated.');
});
$('#exportFinance').addEventListener('click', () => {
  const rows = read(STORE.transactions, []).filter(t => t.type === 'expense');
  if (!rows.length) return toast('There are no expenses to export.');
  const csv = [['Amount INR','Category','Date','Description'], ...rows.map(t => [t.amount,t.category,t.date,t.description])]
    .map(row => row.map(cell => `"${String(cell ?? '').replace(/"/g,'""')}"`).join(',')).join('\n');
  downloadBlob(csv, 'nexora-expenses.csv', 'text/csv');
});
function downloadBlob(content, filename, type) { const blob = new Blob([content], {type}); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href=url; a.download=filename; a.click(); URL.revokeObjectURL(url); }

// AI status and API helper
async function apiRequest(endpoint, body) {
  const response = await fetch(endpoint, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`);
  return data;
}
async function checkAiStatus() {
  try {
    const response = await fetch('/api/health'); const status = await response.json();
    const chips = [$('#aiStatus'), $('#snapAiStatus'), $('#writerAiStatus')];
    chips.forEach(chip => {
      if (!chip) return;
      chip.classList.toggle('disconnected', !status.aiConfigured);
      chip.innerHTML = `<i></i> ${status.aiConfigured ? 'AI connected · ' + esc(status.model) : 'API key not added yet'}`;
    });
  } catch {
    [$('#aiStatus'), $('#snapAiStatus'), $('#writerAiStatus')].forEach(chip => { if (chip) { chip.classList.add('disconnected'); chip.innerHTML = '<i></i> Start NEXORA server'; } });
  }
}
function formatAnswerText(text) {
  return esc(text)
    .replace(/([A-Za-z0-9)\]])\^\(([^)]+)\)/g, '$1<sup>$2</sup>')
    .replace(/([A-Za-z0-9)\]])\^\{([^}]+)\}/g, '$1<sup>$2</sup>')
    .replace(/([A-Za-z0-9)\]])\^([+-]?\d+)/g, '$1<sup>$2</sup>')
    .replace(/\n/g, '<br>');
}
function addChatMessage(role, text) {
  const isUser = role === 'user'; const row = document.createElement('div'); row.className = `message-row ${isUser ? 'user-row' : 'bot-row'}`;
  row.innerHTML = `${isUser ? '' : '<div class="message-avatar">N</div>'}<div class="message ${isUser ? 'user-message' : 'bot-message'}"><span class="message-label">${isUser ? 'YOU' : 'NEXORA TUTOR'}</span><p>${formatAnswerText(text)}</p></div>`;
  $('#chatMessages').appendChild(row); $('#chatMessages').scrollTop = $('#chatMessages').scrollHeight;
  const history = read(STORE.chat, []); history.push({role,text}); write(STORE.chat, history.slice(-30));
}
function restoreChat() {
  const history = read(STORE.chat, []); if (!history.length) return;
  $('#chatMessages').innerHTML = '';
  history.forEach(item => {
    const row = document.createElement('div'); const isUser = item.role === 'user'; row.className = `message-row ${isUser ? 'user-row' : 'bot-row'}`;
    row.innerHTML = `${isUser ? '' : '<div class="message-avatar">N</div>'}<div class="message ${isUser ? 'user-message' : 'bot-message'}"><span class="message-label">${isUser ? 'YOU' : 'NEXORA TUTOR'}</span><p>${formatAnswerText(item.text)}</p></div>`;
    $('#chatMessages').appendChild(row);
  });
}
$('#chatForm').addEventListener('submit', async event => {
  event.preventDefault(); const input = $('#chatInput'); const question = input.value.trim(); if (!question) return;
  const level = $('#counterLevel').value, subject = $('#counterSubject').value;
  addChatMessage('user', question); input.value='';
  const typing = document.createElement('div'); typing.className='typing'; typing.textContent='NEXORA is thinking…'; $('#chatMessages').appendChild(typing);
  $('#chatForm button').disabled = true;
  try { const result = await apiRequest('/api/ask', { question, level, subject }); typing.remove(); addChatMessage('assistant', result.answer); addActivity('Asked My Counter', `${subject} · ${level}`); }
  catch (error) { typing.remove(); addChatMessage('assistant', `I couldn't answer just now. ${error.message}`); }
  finally { $('#chatForm button').disabled = false; }
});
$('#clearChat').addEventListener('click', () => { write(STORE.chat, []); $('#chatMessages').innerHTML = '<div class="message-row bot-row"><div class="message-avatar">N</div><div class="message bot-message"><span class="message-label">NEXORA TUTOR</span><p>Conversation cleared. What would you like to explore next?</p></div></div>'; toast('Conversation cleared.'); });
$('#chatMessages').addEventListener('click', event => { const button = event.target.closest('[data-suggestion]'); if (button) { $('#chatInput').value = button.dataset.suggestion; $('#chatInput').focus(); } });

// Snap & Solve: upload, webcam capture, image-to-AI
let selectedImage = null; let cameraStream = null;
function showImage(file) {
  if (!file) return;
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return toast('Please choose a JPG, PNG or WebP image.');
  if (file.size > 8 * 1024 * 1024) return toast('Please choose an image smaller than 8 MB.');
  selectedImage = file; const reader = new FileReader();
  reader.onload = () => { $('#previewImage').src = reader.result; $('#uploadZone').classList.add('hidden'); $('#cameraBox').classList.add('hidden'); $('#imagePreview').classList.remove('hidden'); };
  reader.readAsDataURL(file);
}
$('#imageUpload').addEventListener('change', event => showImage(event.target.files[0]));
$('#openCamera').addEventListener('click', async () => {
  if (!navigator.mediaDevices?.getUserMedia) return toast('Camera access is not available in this browser. Try using HTTPS or localhost.');
  try { cameraStream = await navigator.mediaDevices.getUserMedia({ video:{ facingMode:{ ideal:'environment' } }, audio:false }); $('#cameraVideo').srcObject = cameraStream; $('#uploadZone').classList.add('hidden'); $('#cameraBox').classList.remove('hidden'); }
  catch { toast('Camera permission was not granted or no camera was found.'); }
});
function closeCamera() { if (cameraStream) cameraStream.getTracks().forEach(track => track.stop()); cameraStream=null; }
$('#closeCamera').addEventListener('click', () => { closeCamera(); $('#cameraBox').classList.add('hidden'); $('#uploadZone').classList.remove('hidden'); });
$('#capturePhoto').addEventListener('click', () => {
  const video=$('#cameraVideo'); if (!video.videoWidth) return toast('Camera is still starting. Try again in a moment.');
  const canvas=document.createElement('canvas'); canvas.width=video.videoWidth; canvas.height=video.videoHeight; canvas.getContext('2d').drawImage(video,0,0);
  canvas.toBlob(blob => { if (blob) showImage(new File([blob], 'nexora-capture.jpg', {type:'image/jpeg'})); closeCamera(); }, 'image/jpeg', .88);
});
$('#removeImage').addEventListener('click', () => { selectedImage=null; $('#imageUpload').value=''; $('#imagePreview').classList.add('hidden'); $('#uploadZone').classList.remove('hidden'); $('#snapResult').innerHTML='<div class="result-empty-art">✧</div><strong>Ready when you are</strong><p>Upload or capture a question, then select “Solve with AI”.</p>'; });
$('#solveImage').addEventListener('click', async () => {
  if (!selectedImage) return toast('Choose an image first.');
  const button=$('#solveImage'); button.disabled=true; button.textContent='Analysing…'; $('#snapResult').innerHTML='<div class="typing">Reading the image and preparing an explanation…</div>';
  try {
    const dataUrl = await new Promise((resolve,reject) => { const reader=new FileReader(); reader.onload=()=>resolve(reader.result); reader.onerror=reject; reader.readAsDataURL(selectedImage); });
    const [header, base64] = dataUrl.split(','); const mimeType = header.match(/data:(.*?);base64/)?.[1] || selectedImage.type;
    const result=await apiRequest('/api/solve-image', { imageData:base64, mimeType, question:`Please solve this question. My selected academic level is ${$('#counterLevel').value}. Explain clearly and step by step.` });
    $('#snapResult').innerHTML=`<div class="snap-answer">${formatAnswerText(result.answer)}</div>`; addActivity('Used Snap & Solve', 'Image question analysed');
  } catch (error) { $('#snapResult').innerHTML=`<div class="empty-state">${esc(error.message)}</div>`; }
  finally { button.disabled=false; button.textContent='Solve with AI ↗'; }
});

// AI Writer
$('#writerInput').addEventListener('input', () => $('#writerCount').textContent = `${$('#writerInput').value.length.toLocaleString()} / 12,000 characters`);
$('#clearWriter').addEventListener('click', () => { $('#writerInput').value=''; $('#writerOutput').textContent='Your improved text will appear here.'; $('#writerCount').textContent='0 / 12,000 characters'; $('#copyWriter').disabled=true; });
$('#runWriter').addEventListener('click', async () => {
  const content=$('#writerInput').value.trim(); if (!content) return toast('Enter some text first.');
  const button=$('#runWriter'); button.disabled=true; button.textContent='Working…'; $('#writerOutput').textContent='NEXORA is working on your text…'; $('#copyWriter').disabled=true;
  try { const result=await apiRequest('/api/write', { task:$('#writerTask').value, content }); $('#writerOutput').textContent=result.answer; $('#copyWriter').disabled=false; addActivity('Used AI Writer', $('#writerTask').value); }
  catch(error) { $('#writerOutput').textContent=error.message; }
  finally { button.disabled=false; button.textContent='Improve text ↗'; }
});
$('#copyWriter').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('#writerOutput').textContent); toast('Copied to clipboard.'); } catch { toast('Clipboard access is unavailable in this browser.'); } });

// Calculator: safe arithmetic parser after character whitelist
let calcExpr='';
const displayCalc = () => { $('#calcDisplay').textContent=calcExpr || '0'; $('#calcExpression').textContent=calcExpr ? 'Expression' : 'Ready'; };
function evaluateCalc(expression) {
  let exp = expression.replace(/π/g,'pi').replace(/×/g,'*').replace(/÷/g,'/').replace(/\^/g,'**').replace(/pi/g,'Math.PI').replace(/\be\b/g,'Math.E');
  exp = exp.replace(/sin\(/g,'Math.sin((Math.PI/180)*').replace(/cos\(/g,'Math.cos((Math.PI/180)*').replace(/tan\(/g,'Math.tan((Math.PI/180)*').replace(/sqrt\(/g,'Math.sqrt(').replace(/log\(/g,'Math.log10(');
  if (!/^[0-9+\-*/().%\sA-Za-z_]+$/.test(exp) || /(?:constructor|prototype|globalThis|window|document|process|require|Function|eval)/i.test(exp)) throw new Error('Invalid expression');
  const value = Function(`"use strict"; return (${exp});`)();
  if (!Number.isFinite(value)) throw new Error('Result is not finite');
  return Number(value.toPrecision(12));
}
$('#calcKeys').addEventListener('click', event => {
  const button=event.target.closest('button'); if(!button) return;
  if(button.dataset.action==='clear'){calcExpr='';displayCalc();return;}
  if(button.dataset.action==='backspace'){calcExpr=calcExpr.slice(0,-1);displayCalc();return;}
  if(button.dataset.action==='equals'){
    try { const result=evaluateCalc(calcExpr); $('#calcExpression').textContent=calcExpr+' ='; calcExpr=String(result); $('#calcDisplay').textContent=calcExpr; }
    catch { toast('Check the expression and try again.'); }
    return;
  }
  calcExpr += button.dataset.value || ''; displayCalc();
});
$('#convertButton').addEventListener('click', () => {
  const value=Number($('#convertValue').value); if(!Number.isFinite(value)) return toast('Enter a valid number.');
  const formulas={'km-m':v=>v*1000,'m-km':v=>v/1000,'m-cm':v=>v*100,'cm-m':v=>v/100,'km-mi':v=>v*.621371,'mi-km':v=>v/0.621371,'kg-g':v=>v*1000,'g-kg':v=>v/1000,'g-mg':v=>v*1000,'mg-g':v=>v/1000,'l-ml':v=>v*1000,'ml-l':v=>v/1000,'quintal-kg':v=>v*100,'kg-quintal':v=>v/100,'acre-sqft':v=>v*43560,'sqft-acre':v=>v/43560,'hectare-acre':v=>v*2.47105,'acre-hectare':v=>v/2.47105,'cm-in':v=>v/2.54,'in-cm':v=>v*2.54,'c-f':v=>v*9/5+32,'f-c':v=>(v-32)*5/9};
  const result=formulas[$('#convertType').value](value); $('#conversionResult').textContent=Number(result.toFixed(4)).toLocaleString('en-IN');
});

// Notes manager — rich text, search, pinning and safe legacy-note compatibility
const NOTE_ALLOWED_TAGS = new Set(['B','STRONG','I','EM','U','P','BR','H2','H3','UL','OL','LI','SUP','SUB','BLOCKQUOTE']);
function cleanNoteHtml(input){
 const template=document.createElement('template');template.innerHTML=String(input||'');
 const walk=node=>[...node.childNodes].forEach(child=>{if(child.nodeType===1){if(!NOTE_ALLOWED_TAGS.has(child.tagName))child.replaceWith(document.createTextNode(child.textContent||''));else{[...child.attributes].forEach(attr=>child.removeAttribute(attr.name));walk(child);}}else if(child.nodeType!==3)child.remove();});
 walk(template.content);return template.innerHTML;
}
function notePlainText(value){const box=document.createElement('div');box.innerHTML=cleanNoteHtml(value);return box.textContent||'';}
function renderNotes(){
 const query=$('#notesSearch').value.toLowerCase();
 const notes=read(STORE.notes,[]).filter(n=>`${n.title} ${notePlainText(n.body)} ${n.category}`.toLowerCase().includes(query)).sort((a,b)=>Number(Boolean(b.pinned))-Number(Boolean(a.pinned))||b.updatedAt-a.updatedAt);
 $('#notesCount').textContent=`${notes.length} note${notes.length===1?'':'s'}`;
 $('#notesGrid').innerHTML=notes.length?notes.map(n=>`<article class="note-card ${n.pinned?'pinned-note':''}" data-edit-note="${n.id}"><div class="note-card-top"><span class="note-category">${esc(n.category)}</span><span class="note-card-actions"><button type="button" class="note-pin" data-pin-note="${n.id}" title="${n.pinned?'Unpin':'Pin'} note">${n.pinned?'★':'☆'}</button><button type="button" class="note-delete" data-delete-note="${n.id}" title="Delete note">×</button></span></div><h3>${esc(n.title)}</h3><div class="note-preview">${cleanNoteHtml(n.body)}</div><small>Updated ${new Date(n.updatedAt).toLocaleDateString('en-IN',{day:'2-digit',month:'short'})} · Click to edit</small></article>`).join(''):'<div class="empty-state">No matching notes. Create a note to get started.</div>';
}
function openNote(note=null){
 $('#noteModalTitle').textContent=note?'Edit note':'Create a note';$('#noteId').value=note?.id||'';$('#noteTitle').value=note?.title||'';$('#noteCategory').value=note?.category||'General';$('#noteBody').value=note?.body||'';$('#noteEditor').innerHTML=note?cleanNoteHtml(note.body):'';$('#noteModal').classList.remove('hidden');
}
$('#newNote').addEventListener('click',()=>openNote());$('#notesSearch').addEventListener('input',renderNotes);
$('#notesGrid').addEventListener('click',event=>{
 const remove=event.target.closest('[data-delete-note]');
 if(remove){event.stopPropagation();if(!confirm('Delete this note? This cannot be undone.'))return;write(STORE.notes,read(STORE.notes,[]).filter(n=>String(n.id)!==remove.dataset.deleteNote));renderNotes();renderDashboard();toast('Note deleted.');return;}
 const pin=event.target.closest('[data-pin-note]');
 if(pin){event.stopPropagation();const notes=read(STORE.notes,[]);const item=notes.find(n=>String(n.id)===pin.dataset.pinNote);if(item){item.pinned=!item.pinned;write(STORE.notes,notes);renderNotes();}return;}
 const card=event.target.closest('[data-edit-note]');if(!card)return;const note=read(STORE.notes,[]).find(n=>String(n.id)===card.dataset.editNote);if(note)openNote(note);
});
$$('[data-note-command]').forEach(button=>button.addEventListener('click',()=>{$('#noteEditor').focus();const cmd=button.dataset.noteCommand;if(cmd==='formatBlock')document.execCommand(cmd,false,button.dataset.noteValue);else document.execCommand(cmd,false,null);}));
$('#noteEditor').addEventListener('input',()=>{$('#noteBody').value=notePlainText($('#noteEditor').innerHTML);});
$('#noteForm').addEventListener('submit',event=>{
 event.preventDefault();const notes=read(STORE.notes,[]);const id=$('#noteId').value;const existing=notes.find(n=>String(n.id)===id);const body=cleanNoteHtml($('#noteEditor').innerHTML);
 if(!notePlainText(body).trim())return toast('Write something in your note first.');
 if(notePlainText(body).length>12000)return toast('Keep each note under 12,000 characters.');
 const note={id:id?Number(id):Date.now(),title:$('#noteTitle').value.trim(),category:$('#noteCategory').value,body,updatedAt:Date.now(),pinned:Boolean(existing?.pinned)};
 if(existing)Object.assign(existing,note);else notes.push(note);write(STORE.notes,notes);$('#noteModal').classList.add('hidden');renderNotes();renderDashboard();addActivity(existing?'Updated a note':'Created a note',note.title);toast('Note saved.');
});

// Productivity tasks
function renderTasks() {
  const all=read(STORE.tasks,[]),filter=$('#taskFilter').value;const tasks=all.filter(t=>filter==='all'||(filter==='done'?t.done:!t.done)).sort((a,b)=>Number(a.done)-Number(b.done)||a.createdAt-b.createdAt);
  $('#taskList').innerHTML=tasks.length?tasks.map(t=>`<div class="task-item ${t.done?'done':''}"><button class="task-check" data-toggle-task="${t.id}" aria-label="Mark task complete">${t.done?'✓':''}</button><div class="task-info"><strong>${esc(t.title)}</strong><small>${t.due?`Due ${formatDate(t.due)}`:'No due date'}</small></div><span class="priority ${esc(t.priority)}">${esc(t.priority)}</span><button class="task-delete" data-delete-task="${t.id}" aria-label="Delete task">×</button></div>`).join(''):'<div class="empty-state">No tasks in this view.</div>';
  const done=all.filter(t=>t.done).length, percent=all.length?Math.round(done/all.length*100):0; $('#taskProgressLabel').textContent=`${percent}% complete`; $('#taskProgressText').textContent=`${percent}%`; $('#taskProgressSub').textContent=`${done} of ${all.length} tasks completed`; $('#taskProgressBar').style.width=`${percent}%`; renderDashboard();
}
$('#taskDue').value=''; $('#taskForm').addEventListener('submit',event=>{event.preventDefault();const tasks=read(STORE.tasks,[]);const title=$('#taskTitle').value.trim();tasks.push({id:Date.now(),title,due:$('#taskDue').value,priority:$('#taskPriority').value,done:false,createdAt:Date.now()});write(STORE.tasks,tasks);event.target.reset();renderTasks();addActivity('Added a task',title);toast('Task added.');});
$('#taskFilter').addEventListener('change',renderTasks);
$('#taskList').addEventListener('click',event=>{
  const toggle=event.target.closest('[data-toggle-task]'),del=event.target.closest('[data-delete-task]');if(!toggle&&!del)return;
  const tasks=read(STORE.tasks,[]);if(toggle){const task=tasks.find(t=>String(t.id)===toggle.dataset.toggleTask);if(task)task.done=!task.done;}
  if(del){const index=tasks.findIndex(t=>String(t.id)===del.dataset.deleteTask);if(index>=0)tasks.splice(index,1);}
  write(STORE.tasks,tasks);renderTasks();
});

// Study planner
function renderStudies(){
  const studies=read(STORE.studies,[]).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  const minutes=studies.reduce((sum,s)=>sum+s.duration,0); $('#studyMinutes').textContent=`${minutes} MIN`; $('#studyMinutesBadge').textContent=`${minutes} MIN`; $('#productivitySessionCount').textContent=studies.length;
  $('#studyList').innerHTML=studies.length?studies.map(s=>{const d=new Date(`${s.date}T00:00:00`);return `<div class="study-item"><div class="study-date"><strong>${d.getDate()}</strong>${d.toLocaleDateString('en-IN',{month:'short'})}</div><div class="study-info"><strong>${esc(s.subject)}</strong><p>${esc(s.focus||'Study session')}</p><small>${esc(s.time||'Time not set')} · ${s.duration} minutes</small></div><button class="task-delete" data-delete-study="${s.id}" aria-label="Delete session">×</button></div>`;}).join(''):'<div class="empty-state">Your study sessions will appear here.</div>';
  renderDashboard();
}
$('#studyDate').value=dateToday();$('#studyForm').addEventListener('submit',event=>{event.preventDefault();const studies=read(STORE.studies,[]);const session={id:Date.now(),subject:$('#studySubject').value.trim(),duration:Number($('#studyDuration').value),focus:$('#studyFocus').value.trim(),date:$('#studyDate').value||dateToday(),time:$('#studyTime').value};if(!Number.isFinite(session.duration)||session.duration<5||session.duration>600)return toast('Choose a duration between 5 and 600 minutes.');studies.push(session);write(STORE.studies,studies);event.target.reset();$('#studyDuration').value=45;$('#studyDate').value=dateToday();$('#studyTime').value='17:00';renderStudies();addActivity('Planned a study session',`${session.subject} · ${session.duration} min`);toast('Study session added.');});
$('#studyList').addEventListener('click',event=>{const b=event.target.closest('[data-delete-study]');if(!b)return;write(STORE.studies,read(STORE.studies,[]).filter(s=>String(s.id)!==b.dataset.deleteStudy));renderStudies();toast('Study session removed.');});

// Global UI events
$('#profileForm').addEventListener('submit',event=>{event.preventDefault();const name=$('#profileName').value.trim();if(!name)return toast('Enter a display name.');write(STORE.profile,{name});$('#profileModal').classList.add('hidden');updateProfileUI();renderDashboard();toast(`Profile updated. Welcome, ${name.split(' ')[0]}!`);});
$('#editProfile').addEventListener('click',openProfile);$('#topAvatar').addEventListener('click',openProfile);$('#profileFromTip').addEventListener('click',openProfile);
$('#dashboardQuickAdd').addEventListener('click',()=>{location.hash='#finance';setTimeout(()=>$('#transactionAmount').focus(),100);});
$('#menuButton').addEventListener('click',()=>$('#sidebar').classList.toggle('open'));
$('#themeToggle').addEventListener('click',()=>{document.body.classList.toggle('dark');localStorage.setItem(STORE.theme,document.body.classList.contains('dark')?'dark':'light');});
$$('[data-close-modal]').forEach(button=>button.addEventListener('click',()=>$('#'+button.dataset.closeModal).classList.add('hidden')));
$$('.modal-backdrop').forEach(backdrop=>backdrop.addEventListener('click',event=>{if(event.target===backdrop)backdrop.classList.add('hidden');}));
document.addEventListener('click',event=>{
  const go=event.target.closest('[data-go]');if(go){event.preventDefault();location.hash=go.dataset.go;}
  const faq=event.target.closest('.faq-question');if(faq){const item=faq.closest('.faq-item');item.classList.toggle('open');faq.querySelector('span').textContent=item.classList.contains('open')?'−':'＋';}
});
document.addEventListener('keydown',event=>{if(event.key==='Enter'&&event.target.classList.contains('faq-question'))event.target.click();if(event.key==='Escape')$$('.modal-backdrop').forEach(m=>m.classList.add('hidden'));});

// Initial boot
if(localStorage.getItem(STORE.theme)==='dark')document.body.classList.add('dark');
$('#yearNow').textContent=new Date().getFullYear();
renderFeatureAreas();renderFAQs();updateProfileUI();restoreChat();renderDashboard();renderFinance();renderNotes();renderTasks();renderStudies();checkAiStatus();
window.addEventListener('hashchange',routeFromHash);routeFromHash();
