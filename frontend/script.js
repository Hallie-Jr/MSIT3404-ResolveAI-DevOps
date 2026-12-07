/* ResolveAI 3.0: shared PostgreSQL incident records and existing AI interface. */
const $ = id => document.getElementById(id);
const API_BASE = window.location.port === '5500'
    ? 'http://127.0.0.1:5000' : '';
const STORAGE_KEY = 'resolveai_incidents_v1'; // Legacy data is never erased.
const THEME_KEY = 'resolveai_theme';
const categories = ['Workplace','Academic','Communication','Relationship','Personal','Technical','Other'];
const statuses = ['Open','In Review','Resolved'];
const fields = {title:'incident-title', category:'category', severity:'severity',
    whatHappened:'what-happened', reaction:'reaction', cause:'cause'};
const form = $('incident-form');
const formStatus = $('form-status');
let incidents = [], visible = [], selected = null, editing = null;
let busy = false, loaded = false;

async function api(path, method = 'GET', data, timeout = 60000) {
    const options = {method, cache:'no-store', signal:AbortSignal.timeout(timeout)};
    if (data !== undefined) {
        options.headers = {'Content-Type':'application/json'};
        options.body = JSON.stringify(data);
    }
    const response = await fetch(API_BASE + '/api' + path, options);
    let result;
    try { result = await response.json(); }
    catch { throw new Error('Unexpected server response (HTTP ' + response.status + ').'); }
    if (!response.ok) throw new Error(result.message || 'HTTP ' + response.status);
    return result;
}

function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
}
function button(label, callback, className = 'secondary-button') {
    const node = element('button', label, className);
    node.type = 'button';
    node.disabled = busy;
    node.addEventListener('click', callback);
    return node;
}
function filterQuery() {
    const params = new URLSearchParams();
    for (const [key,id] of Object.entries({q:'search-incidents',category:'filter-category',severity:'filter-severity',status:'filter-status'})) {
        const value = $(id).value.trim();
        if (value) params.set(key,value);
    }
    return params.toString() ? '?' + params.toString() : '';
}
function notify(message) { $('history-status').textContent = message; }
function lock(state) {
    busy = state;
    document.querySelectorAll('#incident-form input, #incident-form select, #incident-form textarea, #incident-form button, #history input, #history select, #history textarea, #history button').forEach(node => node.disabled = state);
    $('cancel-edit').disabled = state || !editing;
}
async function task(work) {
    if (busy) return;
    lock(true);
    try { await work(); }
    catch (error) { notify('Operation failed: ' + error.message); }
    finally { lock(false); }
}
async function checkServices() {
    const checks = [
        ['/health','backend-status', r => 'Backend online | Version ' + r.version, 'Backend offline'],
        ['/info','ai-service-status', r => r.ai_enabled ? 'AI configured | ' + r.ai_model : 'Demonstration mode | AI not enabled', 'AI configuration unavailable'],
        ['/database/health','database-status', () => 'PostgreSQL connected', 'PostgreSQL unavailable']
    ];
    await Promise.all(checks.map(async ([path,id,message,failure]) => {
        try { const r = await api(path,'GET',undefined,12000); $(id).textContent = message(r); $(id).style.color='var(--success)'; }
        catch { $(id).textContent=failure; $(id).style.color='var(--danger)'; }
    }));
}
function updateStatistics() {
    const counts = {'total-incidents':incidents.length,
        'reviewed-incidents':incidents.filter(x=>x.analysis).length,
        'high-severity':incidents.filter(x=>x.severity==='High').length,
        'ai-analyzed-incidents':incidents.filter(x=>x.analysisMode==='openai').length,
        'resolved-incidents':incidents.filter(x=>x.status==='Resolved').length,
        'open-incidents':incidents.filter(x=>x.status!=='Resolved').length};
    for (const [id,value] of Object.entries(counts)) $(id).textContent = loaded ? value : '—';
}
function renderAnalytics() {
    const chart=$('category-chart'); chart.replaceChildren();
    if (!loaded || !incidents.length) { chart.append(element('p', loaded?'No incident data yet.':'Database data unavailable.', 'empty-message')); return; }
    for (const category of categories) {
        const count=incidents.filter(x=>x.category===category).length;
        const row=element('div',undefined,'chart-row');
        const track=element('div',undefined,'chart-track');
        const fill=element('div',undefined,'chart-fill'); fill.style.width=(100*count/incidents.length)+'%';
        track.append(fill); row.append(element('span',category),track,element('span',count)); chart.append(row);
    }
}
function clearAnalysis() {
    selected=null;
    $('analysis-result').hidden=true; $('ai-loading').hidden=true; $('empty-analysis').hidden=false;
    $('analysis-mode').classList.remove('ai-active','ai-fallback');
    $('analysis-mode').textContent='Select or report an incident.';
}
function displayAnalysis(record) {
    selected=record.id || null;
    const a=record.analysis || {};
    const mode=$('analysis-mode'); mode.classList.remove('ai-active','ai-fallback');
    if (record.analysisMode==='openai') { mode.textContent='AI-generated analysis | OpenAI'; mode.classList.add('ai-active'); }
    else { mode.textContent='Rule-based or legacy demonstration — not a verified new AI result'; mode.classList.add('ai-fallback'); }
    if (!record.id) mode.textContent='Legacy browser record | Previously saved result';
    $('empty-analysis').hidden=true; $('ai-loading').hidden=true; $('analysis-result').hidden=false;
    for (const key of ['summary','reaction','cause','recommendation','prevention']) $('result-'+key).textContent=a[key] || 'Not recorded';
    const steps=Array.isArray(a.action_plan)&&a.action_plan.length?a.action_plan:['No action plan was recorded.'];
    $('result-action-plan').replaceChildren(...steps.map(x=>element('li',x)));
    $('result-model').textContent=record.analysisMode==='openai'?(record.aiModel||'OpenAI'):'Demonstration';
    $('result-processing-time').textContent=typeof record.processingMs==='number'?(record.processingMs/1000).toFixed(2)+' seconds':'Not recorded';
    $('result-instance').textContent=record.backendInstance||'Not recorded';
    $('analysis-warning').hidden=!record.analysisWarning;
    $('analysis-warning').textContent=record.analysisWarning||'';
}
function showRecord(record) {
    displayAnalysis(record);
    $('analysis-panel').scrollIntoView({behavior:'smooth',block:'start'});
}
function renderHistory() {
    const list=$('incident-list'); list.replaceChildren();
    if (!visible.length) { list.append(element('p',loaded?'No matching incidents.':'Database records unavailable.','empty-message')); return; }
    for (const record of visible) {
        const card=element('article',undefined,'record-card');
        card.append(element('h3',record.title), element('p','ID: '+record.id,'record-id'),
            element('p',record.category+' | '+record.severity+' severity | '+record.status+' | '+new Date(record.createdAt).toLocaleString(),'muted'));
        const status=element('select'); status.setAttribute('aria-label','Status for '+record.title);
        for (const s of statuses) { const option=element('option',s); option.value=s; status.append(option); }
        status.value=record.status; status.disabled=busy;
        const notes=element('textarea'); notes.rows=2; notes.maxLength=3000; notes.value=record.resolutionNotes||'';
        notes.placeholder='Describe how the incident was addressed'; notes.setAttribute('aria-label','Resolution notes for '+record.title); notes.disabled=busy;
        card.append(element('label','Resolution status'),status,element('label','Resolution notes'),notes);
        const actions=element('div',undefined,'record-actions');
        actions.append(button('View analysis',()=>task(async()=>showRecord((await api('/incidents/'+record.id)).incident))),
            button('Edit details',()=>task(async()=>{const r=(await api('/incidents/'+record.id)).incident; editing=r.id; for(const [key,id] of Object.entries(fields)) $(id).value=r[key]; $('form-heading').textContent='Edit Incident'; $('analyze-button').textContent='Save & Reanalyze'; formStatus.textContent='Editing '+r.id+'. Saving may make a new paid AI request.'; $('new-incident').scrollIntoView({behavior:'smooth'});})),
            button('Save resolution',()=>task(async()=>{const r=(await api('/incidents/'+record.id,'PATCH',{status:status.value,resolutionNotes:notes.value})).incident; notify('Resolution saved.'); await refresh(); if(selected===r.id) displayAnalysis(r);})),
            button('Delete',()=>{if(!confirm('Permanently delete this incident?')) return; task(async()=>{await api('/incidents/'+record.id,'DELETE'); if(selected===record.id) clearAnalysis(); if(editing===record.id) resetEditor(); notify('Incident deleted.'); await refresh();});},'danger-button'));
        card.append(actions); list.append(card);
    }
}
async function refresh() {
    try {
        const all=await api('/incidents');
        const query=filterQuery();
        const filtered=query?await api('/incidents'+query):all;
        incidents=all.incidents; visible=filtered.incidents; loaded=true;
        updateStatistics(); renderHistory(); renderAnalytics();
        if (selected && !incidents.some(x=>x.id===selected)) clearAnalysis();
        notify(visible.length+' matching record(s) | '+incidents.length+' total');
        return true;
    } catch(error) {
        loaded=false; incidents=[]; visible=[];
        updateStatistics(); renderHistory(); renderAnalytics();
        notify('Cannot load records: '+error.message);
        return false;
    } finally { await checkServices(); }
}
function resetEditor() {
    editing=null; form.reset(); $('form-heading').textContent='Report a New Incident';
    $('analyze-button').textContent='Analyze Incident'; $('cancel-edit').disabled=true;
}
form.addEventListener('submit',event=>{
    event.preventDefault(); if(busy) return;
    const data=Object.fromEntries(Object.entries(fields).map(([key,id])=>[key,$(id).value.trim()]));
    if(Object.values(data).some(x=>!x)) {formStatus.textContent='Complete every field.';return;}
    task(async()=>{
        const oldVisible=!$('analysis-result').hidden;
        $('ai-loading').hidden=false; $('empty-analysis').hidden=true; $('analysis-result').hidden=true;
        $('analyze-button').textContent='Analyzing...'; formStatus.textContent='Analyzing and saving to PostgreSQL...';
        try {
            const path=editing?'/incidents/'+editing:'/incidents';
            const r=(await api(path,editing?'PUT':'POST',data)).incident;
            if (!r || !r.id) throw new Error('Missing saved incident ID.');
            resetEditor(); showRecord(r);
            const refreshed=await refresh();
            formStatus.textContent='Saved to PostgreSQL | '+(r.analysisMode==='openai'?'AI analysis':'Rule-based analysis')+' | ID: '+r.id+(refreshed?'':' | History refresh failed; use Refresh.');
        } catch(error) {
            formStatus.textContent='Save not confirmed: '+error.message+'. Refresh records before retrying; your input is retained.';
            $('analysis-result').hidden=!oldVisible; $('empty-analysis').hidden=oldVisible;
            await checkServices();
        } finally {
            $('ai-loading').hidden=true; $('analyze-button').textContent=editing?'Save & Reanalyze':'Analyze Incident';
        }
    });
});
$('cancel-edit').addEventListener('click',()=>{resetEditor();formStatus.textContent='Edit canceled.';});
$('search-button').addEventListener('click',()=>task(refresh));
$('refresh-history').addEventListener('click',()=>task(refresh));
$('reset-filters').addEventListener('click',()=>task(async()=>{for(const id of ['search-incidents','filter-category','filter-severity','filter-status']) $(id).value='';await refresh();}));
function download(blob,name) {const url=URL.createObjectURL(blob);const a=element('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('export-csv').addEventListener('click',()=>task(async()=>{
    const response=await fetch(API_BASE+'/api/incidents/export.csv'+filterQuery(),{cache:'no-store',signal:AbortSignal.timeout(30000)});
    if(!response.ok) throw new Error('CSV export failed (HTTP '+response.status+').');
    download(await response.blob(),'resolveai-incidents.csv'); notify('CSV exported using current filters.');
}));
// Preserve prior browser records separately. They are not silently uploaded or counted as database records.
let legacy=[];
try {const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]'); if(Array.isArray(saved)) legacy=saved;}catch{}
$('legacy-count').textContent=legacy.length+' previous browser record(s). These remain local and are not in PostgreSQL.';
$('export-legacy').addEventListener('click',()=>download(new Blob([JSON.stringify(legacy,null,2)],{type:'application/json'}),'resolveai-legacy-private.json'));
for(const record of legacy) {
    if(!record || typeof record!=='object') continue;
    const row=element('div',undefined,'record-actions'); row.append(element('span',record.title||'Untitled'));
    if(record.analysis) row.append(button('View old analysis',()=>{if(!busy)showRecord({...record,id:null});}));
    row.append(button('Copy to new form',()=>{if(busy)return;resetEditor();for(const [key,id] of Object.entries(fields)) $(id).value=record[key]||'';formStatus.textContent='Copied legacy fields. Submit to create a new database record; AI may incur charges.';$('new-incident').scrollIntoView({behavior:'smooth'});}));
    $('legacy-list').append(row);
}
function applyTheme(theme) {const dark=theme==='dark';document.body.classList.toggle('dark-mode',dark);$('theme-toggle').textContent=dark?'Light Mode':'Dark Mode';$('theme-toggle').setAttribute('aria-pressed',String(dark));}
try {applyTheme(localStorage.getItem(THEME_KEY)||'light');}catch{applyTheme('light');}
$('theme-toggle').addEventListener('click',()=>{const theme=document.body.classList.contains('dark-mode')?'light':'dark';applyTheme(theme);try{localStorage.setItem(THEME_KEY,theme);}catch{}});
clearAnalysis(); updateStatistics(); task(refresh);
