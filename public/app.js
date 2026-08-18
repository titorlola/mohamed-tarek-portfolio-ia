const API = ''; // same origin
let isAdmin = false;
let showDrafts = false;
let settings = {};
const cache = {}; // collection -> array of items (admin view when isAdmin, else public view)

function esc(s){ return (s==null?'':String(s)).replace(/[&<>"']/g, m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
async function api(path, opts={}){
  const res = await fetch(API + path, { credentials: 'include', headers: {'Content-Type':'application/json'}, ...opts });
  let body = null;
  try{ body = await res.json(); }catch(e){}
  if(!res.ok) throw new Error((body && body.error) || `Request failed (${res.status})`);
  return body;
}

const CONTACT_ICONS = {
  Phone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
  Email: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/></svg>`,
  LinkedIn: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.45 20.45h-3.55v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.36V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.59 0 4.26 2.37 4.26 5.45zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56z"/></svg>`,
  Location: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
  WhatsApp: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.47 14.38c-.29-.15-1.73-.85-2-.95-.27-.1-.46-.15-.66.15s-.76.95-.93 1.14c-.17.2-.34.22-.63.07-.29-.15-1.22-.45-2.32-1.43-.86-.77-1.44-1.71-1.6-2-.17-.29-.02-.45.13-.6.13-.13.29-.34.44-.51.15-.17.19-.29.29-.49.1-.2.05-.37-.02-.51-.07-.15-.66-1.59-.91-2.18-.24-.58-.48-.5-.66-.51h-.56c-.2 0-.51.07-.78.37-.27.29-1.02 1-1.02 2.44s1.05 2.83 1.19 3.03c.15.2 2.06 3.15 5 4.41.7.3 1.24.48 1.67.61.7.22 1.34.19 1.84.12.56-.08 1.73-.71 1.98-1.39.24-.68.24-1.27.17-1.39-.07-.12-.27-.2-.56-.34z"/><path d="M12 2a10 10 0 0 0-8.62 15.06L2 22l5.06-1.33A10 10 0 1 0 12 2zm0 18.2a8.17 8.17 0 0 1-4.17-1.14l-.3-.18-3.1.81.83-3-.2-.31A8.2 8.2 0 1 1 12 20.2z"/></svg>`,
  Other: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/></svg>`
};

/* ---------------- field schemas for the generic admin editor ---------------- */
const SCHEMAS = {
  experience: [
    {key:'title', label:'Job Title', type:'text'},
    {key:'company', label:'Company', type:'text'},
    {key:'type', label:'Employment Type', type:'select', options:['Full-time','Part-time','Contract','Freelance','Internship','Temporary','Volunteer']},
    {key:'workLocation', label:'Work Location', type:'select', options:['On-site','Hybrid','Remote']},
    {key:'start', label:'Start Date', type:'text'},
    {key:'end', label:'End Date', type:'text'},
    {key:'current', label:'Current position', type:'checkbox'},
    {key:'description', label:'Description', type:'textarea'},
    {key:'achievements', label:'Achievements (one per line)', type:'list'},
    {key:'skills', label:'Skills (comma separated)', type:'csv'}
  ],
  certifications: [
    {key:'name', label:'Certificate Name', type:'text'},
    {key:'org', label:'Issuing Organization', type:'text'},
    {key:'date', label:'Issue Date', type:'text'},
    {key:'category', label:'Category', type:'select', options:['Internal Audit, Risk Management & Governance','Ethics, Compliance & ESG','Business Continuity & Strategic Management','Data Analytics, Technology & Artificial Intelligence','Fraud & Finance']},
    {key:'credentialId', label:'Credential ID', type:'text'},
    {key:'credentialUrl', label:'Credential URL', type:'text'},
    {key:'img', label:'Certificate Image', type:'image'},
    {key:'skills', label:'Skills (comma separated)', type:'csv'}
  ],
  licenses: [
    {key:'name', label:'License Name', type:'text'},
    {key:'org', label:'Issuing Organization', type:'text'},
    {key:'issueDate', label:'Issue Date', type:'text'},
    {key:'expiryDate', label:'Expiration Date', type:'text'},
    {key:'status', label:'Status', type:'select', options:['Active','Expired']},
    {key:'credentialId', label:'Credential ID', type:'text'},
    {key:'credentialUrl', label:'Credential URL', type:'text'},
    {key:'file', label:'License Document', type:'image'}
  ],
  skills: [
    {key:'name', label:'Skill Name', type:'text'},
    {key:'category', label:'Category', type:'select', options:['Data & Analytics','Microsoft Office','Audit & Risk','GRC','Credit Risk','Compliance','Power BI','AI','Business Continuity','Fraud Risk','Strategy']}
  ],
  projects: [
    {key:'title', label:'Project Title', type:'text'},
    {key:'category', label:'Category', type:'text'},
    {key:'description', label:'Description', type:'textarea'},
    {key:'businessValue', label:'Business Value', type:'textarea'},
    {key:'tools', label:'Tools (comma separated)', type:'csv'},
    {key:'kpis', label:'Key KPIs (comma separated)', type:'csv'},
    {key:'url', label:'Project / Dashboard URL', type:'text'},
    {key:'cover', label:'Cover Image', type:'image'},
    {key:'demoData', label:'Uses demonstration data', type:'checkbox'}
  ],
  education: [
    {key:'degree', label:'Degree', type:'text'},
    {key:'school', label:'School / University', type:'text'},
    {key:'location', label:'Location', type:'text'},
    {key:'start', label:'Start Date', type:'text'},
    {key:'end', label:'End Date', type:'text'},
    {key:'description', label:'Description', type:'textarea'}
  ],
  achievements: [
    {key:'value', label:'Value (e.g. 37+, EGP 100M+, 30%)', type:'text'},
    {key:'label', label:'Label', type:'text'}
  ],
  contact_links: [
    {key:'type', label:'Type', type:'select', options:['Phone','Email','LinkedIn','WhatsApp','Location','Other']},
    {key:'label', label:'Display Label', type:'text'},
    {key:'value', label:'Displayed Value', type:'text'},
    {key:'action', label:'Link (tel:/mailto:/https://...)', type:'text'}
  ],
  licenses: [
    {key:'name', label:'License Name', type:'text'},
    {key:'org', label:'Issuing Organization', type:'text'},
    {key:'orgLogo', label:'Organization Logo', type:'image'},
    {key:'issueDate', label:'Issue Date', type:'text'},
    {key:'expiryDate', label:'Expiration Date', type:'text'},
    {key:'doesNotExpire', label:'Does not expire', type:'checkbox'},
    {key:'credentialId', label:'Credential ID', type:'text'},
    {key:'credentialUrl', label:'Credential URL', type:'text'},
    {key:'file', label:'License File', type:'image'},
    {key:'description', label:'Description', type:'textarea'},
    {key:'skills', label:'Associated Skills (comma separated)', type:'csv'}
  ],
  dashboards: [
    {key:'name', label:'Dashboard Name', type:'text'},
    {key:'type', label:'Dashboard Type', type:'select', options:['Power BI','Interactive Dashboard','Image','PDF','External Dashboard','Other']},
    {key:'description', label:'Description', type:'textarea'},
    {key:'businessContext', label:'Business Context', type:'textarea'},
    {key:'businessObjective', label:'Business Objective', type:'textarea'},
    {key:'purpose', label:'Purpose', type:'text'},
    {key:'targetAudience', label:'Target Audience', type:'text'},
    {key:'tools', label:'Tools Used (comma separated)', type:'csv'},
    {key:'dataPeriod', label:'Data Period', type:'text'},
    {key:'dataSource', label:'Data Source', type:'text'},
    {key:'embedUrl', label:'Power BI Embed URL', type:'text'},
    {key:'externalUrl', label:'External Dashboard URL', type:'text'},
    {key:'cover', label:'Cover Image', type:'image'},
    {key:'screenshots', label:'Screenshot URLs (one per line)', type:'list'},
    {key:'businessValue', label:'Business Value', type:'textarea'},
    {key:'skills', label:'Associated Skills (comma separated)', type:'csv'},
    {key:'featured', label:'Featured', type:'checkbox'}
  ],
  dashboard_aspects: [
    {key:'name', label:'Aspect Name', type:'text'},
    {key:'description', label:'Short Description', type:'textarea'},
    {key:'icon', label:'Icon (emoji or short label)', type:'text'}
  ],
  dashboard_kpis: [
    {key:'name', label:'KPI Name', type:'text'},
    {key:'value', label:'Value', type:'text'},
    {key:'unit', label:'Unit', type:'text'},
    {key:'target', label:'Target', type:'text'},
    {key:'actual', label:'Actual', type:'text'},
    {key:'period', label:'Period', type:'text'},
    {key:'category', label:'Category', type:'text'},
    {key:'description', label:'Description', type:'textarea'}
  ],
  dashboard_insights: [
    {key:'title', label:'Insight Title', type:'text'},
    {key:'description', label:'Description', type:'textarea'},
    {key:'riskLevel', label:'Risk Level', type:'select', options:['Low','Medium','High']},
    {key:'businessImpact', label:'Business Impact', type:'textarea'},
    {key:'recommendation', label:'Recommendation', type:'textarea'}
  ],
  datasets: [
    {key:'name', label:'Dataset Name', type:'text'},
    {key:'description', label:'Description', type:'textarea'},
    {key:'sourceType', label:'Data Source Type', type:'text'},
    {key:'dataPeriod', label:'Data Period', type:'text'},
    {key:'recordCount', label:'Number of Records', type:'text'},
    {key:'businessArea', label:'Business Area', type:'text'},
    {key:'sensitivity', label:'Data Sensitivity', type:'select', options:['Public','Internal','Confidential']},
    {key:'demoOrReal', label:'Demo / Real', type:'select', options:['Demo','Real']},
    {key:'associatedDashboard', label:'Associated Dashboard (name)', type:'text'},
    {key:'tools', label:'Tools Used (comma separated)', type:'csv'}
  ]
};
const SECTIONS = ['experience','certifications','licenses','skills','projects','dashboards','education','achievements','contact_links'];
const DASHBOARD_CHILD_COLLECTIONS = ['dashboard_aspects','dashboard_kpis','dashboard_insights'];
const ADMIN_ONLY_SECTIONS = ['datasets']; // private by default, never fetched via the public API

/* ---------------- generic fetch + render ---------------- */
async function loadAll(){
  settings = await api('/api/public/settings/all');
  for(const col of SECTIONS){
    cache[col] = isAdmin
      ? await api(`/api/admin/${col}`)
      : await api(`/api/public/${col}`);
  }
  if(isAdmin){
    for(const col of ADMIN_ONLY_SECTIONS){
      cache[col] = await api(`/api/admin/${col}`);
    }
  } else {
    ADMIN_ONLY_SECTIONS.forEach(col => { cache[col] = []; });
  }
}

function visible(items){
  return items.filter(it => it.published || (isAdmin && showDrafts));
}

function renderProfile(){
  const p = settings.profile || {};
  document.getElementById('heroName').textContent = p.name || 'Mohamed Tarek Salem';
  document.getElementById('heroTitle').textContent = p.title || '';
  document.getElementById('heroStatement').textContent = p.statement || '';
  document.getElementById('footerName').textContent = p.name || 'Mohamed Tarek Salem';
  document.getElementById('footerTitle').textContent = p.title || '';
  document.getElementById('aboutBody').innerHTML = (p.about||[]).map(par=>`<p style="margin-bottom:14px;">${esc(par)}</p>`).join('');
  document.getElementById('pageTitle').textContent = (settings.site && settings.site.title) || document.title;
  document.getElementById('pageDesc').setAttribute('content', (settings.site && settings.site.metaDescription) || '');
  const cvBtn = document.getElementById('downloadCvBtn');
  if(settings.cv && settings.cv.url){ cvBtn.style.display=''; cvBtn.href = settings.cv.url; cvBtn.setAttribute('download',''); }
  else cvBtn.style.display='none';
}

function renderMetrics(){
  const items = visible(cache.achievements||[]).sort((a,b)=>a.display_order-b.display_order);
  document.getElementById('metricGrid').innerHTML = items.map(it=>
    `<div class="metric"><div class="num">${esc(it.data.value)}</div><div class="label">${esc(it.data.label)}</div></div>`).join('')
    || `<p style="color:var(--text-secondary);grid-column:1/-1;">No achievements published yet.</p>`;
}

function renderExperience(){
  const items = visible(cache.experience||[]).sort((a,b)=> (b.data.current?1:0)-(a.data.current?1:0) || a.display_order-b.display_order);
  document.getElementById('list-experience').innerHTML = items.map(it=>{
    const d = it.data;
    const draft = !it.published ? `<span class="draft-badge">Draft</span>` : '';
    return `<div class="tl-item"><div class="tl-dot"></div><div class="tl-card">
      <div class="tl-top"><div><div class="tl-title">${esc(d.title)} ${d.current?'<span class="draft-badge" style="background:rgba(36,177,177,.15);color:var(--accent);border-color:var(--accent)">Current</span>':''} ${draft}</div>
      <div class="tl-company">${esc(d.company)}</div></div>
      <div class="tl-meta">${esc(d.start)} – ${d.current?'Present':esc(d.end)}</div></div>
      <div class="tl-meta" style="margin:8px 0;">${esc(d.type)} · ${esc(d.workLocation)}</div>
      <p style="color:var(--text-secondary);font-size:14px;">${esc(d.description)}</p>
      ${(d.achievements&&d.achievements.length)?`<ul style="margin-top:8px;padding-left:18px;color:var(--text-secondary);font-size:13.5px;">${d.achievements.map(a=>`<li>${esc(a)}</li>`).join('')}</ul>`:''}
      <div class="tl-tags">${(d.skills||[]).map(s=>`<span class="tag">${esc(s)}</span>`).join('')}</div>
      <div class="tl-tags admin-only" style="margin-top:12px;"><button class="btn btn-ghost btn-sm" onclick="openItemModal('experience', ${it.id})">Edit</button></div>
    </div></div>`;
  }).join('') || `<p style="color:var(--text-secondary);">No experience published yet.</p>`;
}

function renderCerts(){
  const items = visible(cache.certifications||[]).sort((a,b)=>a.display_order-b.display_order);
  document.getElementById('list-certifications').innerHTML = items.map(it=>{
    const d = it.data;
    const draft = !it.published ? `<span class="draft-badge" style="display:inline-block;margin-bottom:8px;">Draft</span>` : '';
    return `<div class="cert-card">${draft}
      ${d.img?`<img src="${esc(d.img)}" class="cert-thumb" alt="${esc(d.name)}">`:''}
      <div style="font-size:11px;color:var(--accent);text-transform:uppercase;letter-spacing:.06em;margin-bottom:6px;">${esc(d.category||'')}</div>
      <div style="font-size:14.5px;font-weight:600;margin-bottom:4px;">${esc(d.name)}</div>
      <div style="color:var(--accent);font-size:12.5px;margin-bottom:8px;">${esc(d.org||'')}</div>
      <div class="tl-tags">${(d.skills||[]).map(s=>`<span class="tag">${esc(s)}</span>`).join('')}</div>
      ${d.credentialUrl?`<a href="${esc(d.credentialUrl)}" target="_blank" class="btn btn-ghost btn-sm" style="margin-top:10px;">Verify Credential</a>`:''}
      <div class="admin-only" style="margin-top:10px;"><button class="btn btn-ghost btn-sm" onclick="openItemModal('certifications', ${it.id})">Edit</button></div>
    </div>`;
  }).join('') || `<p style="color:var(--text-secondary);">No certifications published yet.</p>`;
}

function renderProjects(){
  const items = visible(cache.projects||[]).sort((a,b)=>a.display_order-b.display_order);
  document.getElementById('list-projects').innerHTML = items.map(it=>{
    const d = it.data;
    const draft = !it.published ? `<span class="draft-badge" style="display:inline-block;margin-bottom:8px;">Draft</span>` : '';
    return `<div class="proj-card">${draft}
      ${d.demoData?`<div style="display:inline-block;font-size:10.5px;font-family:'IBM Plex Mono',monospace;color:#0B1F33;background:var(--accent);padding:2px 7px;border-radius:4px;margin-bottom:8px;">Demonstration Data</div>`:''}
      <div style="font-size:11px;color:var(--accent);text-transform:uppercase;margin-bottom:6px;">${esc(d.category||'')}</div>
      <div style="font-size:16px;font-weight:600;margin-bottom:8px;">${esc(d.title)}</div>
      <p style="color:var(--text-secondary);font-size:13.5px;margin-bottom:10px;">${esc(d.description||'')}</p>
      <div class="tl-tags">${(d.kpis||[]).map(k=>`<span class="tag">${esc(k)}</span>`).join('')}</div>
      ${d.url?`<a href="${esc(d.url)}" target="_blank" class="btn btn-ghost btn-sm" style="margin-top:10px;">View</a>`:''}
      <div class="admin-only" style="margin-top:10px;"><button class="btn btn-ghost btn-sm" onclick="openItemModal('projects', ${it.id})">Edit</button></div>
    </div>`;
  }).join('') || `<p style="color:var(--text-secondary);">No projects published yet.</p>`;
}

function renderLicenses(){
  const items = visible(cache.licenses||[]).sort((a,b)=>a.display_order-b.display_order);
  document.getElementById('list-licenses').innerHTML = items.map(it=>{
    const d = it.data;
    const draft = !it.published ? `<span class="draft-badge" style="display:inline-block;margin-bottom:8px;">Draft</span>` : '';
    const status = d.doesNotExpire ? 'Does not expire' : (d.expiryDate ? `Expires ${esc(d.expiryDate)}` : '');
    return `<div class="cert-card">${draft}
      ${d.file?`<img src="${esc(d.file)}" class="cert-thumb" alt="${esc(d.name)}">`:''}
      <div style="font-size:14.5px;font-weight:600;margin-bottom:4px;">${esc(d.name)}</div>
      <div style="color:var(--accent);font-size:12.5px;margin-bottom:4px;">${esc(d.org||'')}</div>
      <div class="tl-meta" style="margin-bottom:8px;">${d.issueDate?('Issued '+esc(d.issueDate)+' · '):''}${esc(status)}</div>
      <div class="tl-tags">${(d.skills||[]).map(s=>`<span class="tag">${esc(s)}</span>`).join('')}</div>
      ${d.credentialUrl?`<a href="${esc(d.credentialUrl)}" target="_blank" class="btn btn-ghost btn-sm" style="margin-top:10px;">Verify Credential</a>`:''}
      <div class="admin-only" style="margin-top:10px;"><button class="btn btn-ghost btn-sm" onclick="openItemModal('licenses', ${it.id})">Edit</button></div>
    </div>`;
  }).join('') || `<p style="color:var(--text-secondary);">No licenses published yet.</p>`;
}

/* ---------------- Dashboards + nested Aspects / KPIs / Insights ---------------- */
function renderDashboards(){
  const items = visible(cache.dashboards||[]).sort((a,b)=> (b.featured?1:0)-(a.featured?1:0) || a.display_order-b.display_order);
  document.getElementById('list-dashboards').innerHTML = items.map(it=>{
    const d = it.data;
    const draft = !it.published ? `<span class="draft-badge" style="display:inline-block;margin-bottom:8px;">Draft</span>` : '';
    return `<div class="proj-card">${draft}
      ${it.featured?`<div style="display:inline-block;font-size:10.5px;font-family:'IBM Plex Mono',monospace;color:#0B1F33;background:var(--accent);padding:2px 7px;border-radius:4px;margin-bottom:8px;">Featured</div>`:''}
      <div style="font-size:11px;color:var(--accent);text-transform:uppercase;margin-bottom:6px;">${esc(d.type||'')}</div>
      <div style="font-size:16px;font-weight:600;margin-bottom:8px;">${esc(d.name)}</div>
      <p style="color:var(--text-secondary);font-size:13.5px;margin-bottom:10px;">${esc(d.description||'')}</p>
      <button class="btn btn-ghost btn-sm" onclick="openDashboardDetail(${it.id})">Open Dashboard</button>
      <div class="admin-only" style="margin-top:10px;"><button class="btn btn-ghost btn-sm" onclick="openItemModal('dashboards', ${it.id})">Edit</button></div>
    </div>`;
  }).join('') || `<p style="color:var(--text-secondary);">No dashboards published yet.</p>`;
}

let currentDashboardId = null;
window.openDashboardDetail = async function(id){
  currentDashboardId = id;
  await refreshDashboardModal();
  openModal('dashboardModal');
};
async function refreshDashboardModal(){
  const id = currentDashboardId; if(!id) return;
  const dash = (cache.dashboards||[]).find(x=>x.id===id);
  if(!dash) return;
  const d = dash.data;
  const fetchChild = async (col) => isAdmin ? api(`/api/admin/${col}?parent_id=${id}`) : api(`/api/public/${col}?parent_id=${id}`);
  const [aspects, kpis, insights] = await Promise.all(DASHBOARD_CHILD_COLLECTIONS.map(fetchChild));
  cache.dashboard_aspects = aspects; cache.dashboard_kpis = kpis; cache.dashboard_insights = insights;
  const visAspects = visible(aspects).sort((a,b)=>a.display_order-b.display_order);
  const visKpis = visible(kpis).sort((a,b)=>a.display_order-b.display_order);
  const visInsights = visible(insights).sort((a,b)=>a.display_order-b.display_order);

  const embed = (d.type==='Power BI' && d.embedUrl)
    ? `<iframe src="${esc(d.embedUrl)}" style="width:100%;height:420px;border:1px solid var(--border);border-radius:10px;" allowfullscreen></iframe>`
    : (d.cover ? `<img src="${esc(d.cover)}" style="width:100%;border-radius:10px;border:1px solid var(--border);">` : '');

  const adminAddRow = (col, label) => isAdmin ? `<button class="btn btn-ghost btn-sm" onclick="openItemModal('${col}', null, ${id})">+ Add ${label}</button>` : '';

  document.getElementById('dashboardModalBody').innerHTML = `
    <h3 style="margin-bottom:4px;">${esc(d.name)}</h3>
    <div class="tl-meta" style="margin-bottom:16px;">${esc(d.type||'')}${d.dataPeriod?' · '+esc(d.dataPeriod):''}${d.dataSource?' · '+esc(d.dataSource):''}</div>
    ${d.description?`<p style="color:var(--text-secondary);font-size:14px;margin-bottom:14px;">${esc(d.description)}</p>`:''}
    ${d.businessObjective?`<div style="margin-bottom:14px;"><strong style="font-size:13px;">Business Objective</strong><p style="color:var(--text-secondary);font-size:13.5px;">${esc(d.businessObjective)}</p></div>`:''}
    ${d.businessContext?`<div style="margin-bottom:14px;"><strong style="font-size:13px;">Business Context</strong><p style="color:var(--text-secondary);font-size:13.5px;">${esc(d.businessContext)}</p></div>`:''}
    ${embed?`<div style="margin-bottom:18px;">${embed}</div>`:''}
    ${(!embed && d.screenshots && d.screenshots.length)?`<div style="margin-bottom:18px;">${d.screenshots.map(s=>`<img src="${esc(s)}" style="width:100%;border-radius:10px;border:1px solid var(--border);margin-bottom:10px;">`).join('')}</div>`:''}
    ${d.externalUrl?`<a href="${esc(d.externalUrl)}" target="_blank" class="btn btn-primary btn-sm" style="margin-bottom:20px;">Open Interactive Dashboard</a>`:''}

    <div style="margin-bottom:20px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><strong style="font-size:14px;">Dashboard Aspects</strong>${adminAddRow('dashboard_aspects','Aspect')}</div>
      <div class="card-grid">${visAspects.map(a=>`<div class="cert-card">
        <div style="font-size:20px;margin-bottom:6px;">${esc(a.data.icon||'📊')}</div>
        <div style="font-weight:600;font-size:14px;margin-bottom:4px;">${esc(a.data.name)}</div>
        <div style="color:var(--text-secondary);font-size:13px;">${esc(a.data.description||'')}</div>
        ${!a.published?'<span class="draft-badge" style="margin-top:8px;display:inline-block;">Draft</span>':''}
        <div class="admin-only" style="margin-top:8px;"><button class="btn btn-ghost btn-sm" onclick="openItemModal('dashboard_aspects', ${a.id}, ${id})">Edit</button></div>
      </div>`).join('') || `<p style="color:var(--text-secondary);font-size:13px;">No aspects yet.</p>`}</div>
    </div>

    <div style="margin-bottom:20px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><strong style="font-size:14px;">KPIs</strong>${adminAddRow('dashboard_kpis','KPI')}</div>
      <div class="card-grid">${visKpis.map(k=>`<div class="cert-card">
        <div style="font-family:'IBM Plex Mono',monospace;color:var(--accent);font-size:20px;margin-bottom:4px;">${esc(k.data.value)}${k.data.unit?' '+esc(k.data.unit):''}</div>
        <div style="font-weight:600;font-size:13.5px;margin-bottom:4px;">${esc(k.data.name)}</div>
        ${k.data.target?`<div style="color:var(--text-secondary);font-size:12px;">Target: ${esc(k.data.target)} · Actual: ${esc(k.data.actual||'')}</div>`:''}
        ${!k.published?'<span class="draft-badge" style="margin-top:8px;display:inline-block;">Draft</span>':''}
        <div class="admin-only" style="margin-top:8px;"><button class="btn btn-ghost btn-sm" onclick="openItemModal('dashboard_kpis', ${k.id}, ${id})">Edit</button></div>
      </div>`).join('') || `<p style="color:var(--text-secondary);font-size:13px;">No KPIs yet.</p>`}</div>
    </div>

    <div style="margin-bottom:20px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><strong style="font-size:14px;">Key Insights</strong>${adminAddRow('dashboard_insights','Insight')}</div>
      ${visInsights.map(ins=>`<div class="cert-card" style="margin-bottom:10px;">
        <div style="font-weight:600;font-size:13.5px;margin-bottom:6px;">${esc(ins.data.title)}</div>
        <p style="color:var(--text-secondary);font-size:13px;margin-bottom:8px;">${esc(ins.data.description||'')}</p>
        <div class="tl-tags">
          ${ins.data.riskLevel?`<span class="tag">Risk: ${esc(ins.data.riskLevel)}</span>`:''}
          ${!ins.published?'<span class="draft-badge">Draft</span>':''}
        </div>
        ${ins.data.businessImpact?`<div style="color:var(--text-secondary);font-size:12.5px;margin-top:8px;"><strong>Business impact:</strong> ${esc(ins.data.businessImpact)}</div>`:''}
        ${ins.data.recommendation?`<div style="color:var(--text-secondary);font-size:12.5px;margin-top:4px;"><strong>Recommendation:</strong> ${esc(ins.data.recommendation)}</div>`:''}
        <div class="admin-only" style="margin-top:8px;"><button class="btn btn-ghost btn-sm" onclick="openItemModal('dashboard_insights', ${ins.id}, ${id})">Edit</button></div>
      </div>`).join('') || `<p style="color:var(--text-secondary);font-size:13px;">No insights yet.</p>`}
    </div>

    ${d.businessValue?`<div style="margin-bottom:10px;"><strong style="font-size:14px;">Business Value</strong><p style="color:var(--text-secondary);font-size:13.5px;">${esc(d.businessValue)}</p></div>`:''}
    <div class="tl-tags">${(d.skills||[]).map(s=>`<span class="tag">${esc(s)}</span>`).join('')}</div>
  `;
  document.querySelectorAll('#dashboardModalBody .admin-only').forEach(el=> el.style.display = isAdmin ? '' : 'none');
}

/* ---------------- Datasets (admin-only, private by default) ---------------- */
function renderDatasets(){
  const wrap = document.getElementById('datasetsSection');
  if(!isAdmin){ wrap.style.display='none'; return; }
  wrap.style.display='';
  const items = (cache.datasets||[]).sort((a,b)=>a.display_order-b.display_order);
  document.getElementById('list-datasets').innerHTML = items.map(it=>{
    const d = it.data;
    return `<div class="cert-card">
      <span class="draft-badge" style="background:#2a1620;color:#e08b9a;border-color:#4a2530;display:inline-block;margin-bottom:8px;">Private</span>
      <div style="font-weight:600;font-size:14px;margin-bottom:4px;">${esc(d.name)}</div>
      <div style="color:var(--text-secondary);font-size:12.5px;margin-bottom:8px;">${esc(d.businessArea||'')} · ${esc(d.demoOrReal||'')} · ${esc(d.sensitivity||'')}</div>
      <p style="color:var(--text-secondary);font-size:13px;">${esc(d.description||'')}</p>
      <div style="margin-top:10px;"><button class="btn btn-ghost btn-sm" onclick="openItemModal('datasets', ${it.id})">Edit</button></div>
    </div>`;
  }).join('') || `<p style="color:var(--text-secondary);">No datasets yet.</p>`;
}

function renderEducation(){
  const items = visible(cache.education||[]).sort((a,b)=>a.display_order-b.display_order);
  document.getElementById('list-education').innerHTML = items.map(it=>{
    const d = it.data;
    return `<div class="tl-card" style="max-width:520px;margin-bottom:12px;">
      <div class="tl-title">${esc(d.degree)}</div>
      <div class="tl-company">${esc(d.school)}${d.location?', '+esc(d.location):''}</div>
      <div class="tl-meta">${esc(d.start)} – ${esc(d.end)}</div>
      ${d.description?`<p style="color:var(--text-secondary);font-size:13.5px;margin-top:8px;">${esc(d.description)}</p>`:''}
      <div class="admin-only" style="margin-top:10px;"><button class="btn btn-ghost btn-sm" onclick="openItemModal('education', ${it.id})">Edit</button></div>
    </div>`;
  }).join('') || `<p style="color:var(--text-secondary);">No education published yet.</p>`;
}

function renderSkills(){
  const items = visible(cache.skills||[]).sort((a,b)=>a.display_order-b.display_order);
  const groups = {};
  items.forEach(it=>{ (groups[it.data.category||'Other'] = groups[it.data.category||'Other']||[]).push(it); });
  document.getElementById('skillGroups').innerHTML = Object.keys(groups).map(g=>
    `<div style="margin-bottom:20px;"><h4 style="font-size:13px;color:var(--text-secondary);text-transform:uppercase;letter-spacing:.06em;margin-bottom:10px;">${esc(g)}</h4>
     <div class="skill-chips">${groups[g].map(it=>`<span class="chip" ${isAdmin?`style="cursor:pointer;" onclick="openItemModal('skills', ${it.id})"`:''}>${esc(it.data.name)}${!it.published?' (draft)':''}</span>`).join('')}</div></div>`
  ).join('') || `<p style="color:var(--text-secondary);">No skills published yet.</p>`;
}

function renderContacts(){
  const items = visible(cache.contact_links||[]).sort((a,b)=>a.display_order-b.display_order);
  const grid = document.getElementById('list-contact_links');
  const footer = document.getElementById('footerLinks');
  grid.innerHTML=''; footer.innerHTML='';
  items.forEach(it=>{
    const d = it.data;
    const icon = CONTACT_ICONS[d.type] || CONTACT_ICONS.Other;
    const newTab = ['LinkedIn','WhatsApp','Location'].includes(d.type);
    const href = d.action || '#';
    grid.innerHTML += `<a class="contact-card" href="${esc(href)}" ${newTab?'target="_blank" rel="noopener"':''} aria-label="${esc(d.label)}: ${esc(d.value)}">
      <div class="ic">${icon}</div><div><div class="label">${esc(d.label)}</div><div class="value">${esc(d.value)}</div></div>
      ${isAdmin?`<button class="btn btn-ghost btn-sm admin-only" style="margin-left:auto;" onclick="event.preventDefault();event.stopPropagation();openItemModal('contact_links', ${it.id})">Edit</button>`:''}
    </a>`;
    if(['Phone','Email','LinkedIn','WhatsApp'].includes(d.type)){
      footer.innerHTML += `<a href="${esc(href)}" ${newTab?'target="_blank" rel="noopener"':''}>${esc(d.label)}</a>`;
    }
  });
}

function renderAll(){
  renderProfile(); renderMetrics(); renderExperience(); renderCerts(); renderLicenses(); renderProjects();
  renderDashboards(); renderEducation(); renderSkills(); renderContacts(); renderDatasets();
  document.querySelectorAll('.admin-only').forEach(el=> el.style.display = isAdmin ? '' : 'none');
  document.getElementById('adminBar').classList.toggle('on', isAdmin);
}

/* ---------------- modal plumbing ---------------- */
function openModal(id){ document.getElementById(id).classList.add('open'); }
function closeModal(id){ document.getElementById(id).classList.remove('open'); }
document.querySelectorAll('[data-close]').forEach(b=> b.addEventListener('click', ()=> closeModal(b.dataset.close)));
document.querySelectorAll('.modal-overlay').forEach(o=> o.addEventListener('click', e=>{ if(e.target===o) o.classList.remove('open'); }));

/* ---------------- login / logout / change password ---------------- */
function openLoginModal(){
  document.getElementById('loginUser').value=''; document.getElementById('loginPw').value='';
  document.getElementById('loginErr').style.display='none';
  document.getElementById('loginPw').type='password';
  document.getElementById('togglePwBtn').textContent='👁';
  openModal('loginModal');
}
document.getElementById('navAdminBtn').addEventListener('click', openLoginModal);
document.getElementById('togglePwBtn').addEventListener('click', ()=>{
  const pw = document.getElementById('loginPw');
  pw.type = pw.type==='password' ? 'text' : 'password';
  document.getElementById('togglePwBtn').textContent = pw.type==='password' ? '👁' : '🙈';
});
document.getElementById('doLogin').addEventListener('click', async ()=>{
  const username = document.getElementById('loginUser').value.trim();
  const password = document.getElementById('loginPw').value;
  if(!username || !password) return;
  try{
    await api('/api/auth/login', { method:'POST', body: JSON.stringify({username, password}) });
    isAdmin = true;
    closeModal('loginModal');
    await loadAll(); renderAll();
  }catch(err){
    document.getElementById('loginErr').textContent = err.message;
    document.getElementById('loginErr').style.display='block';
  }
});
document.getElementById('logoutBtn').addEventListener('click', async ()=>{
  await api('/api/auth/logout', { method:'POST' });
  isAdmin = false; showDrafts = false;
  await loadAll(); renderAll();
});
document.getElementById('toggleDrafts').addEventListener('change', e=>{ showDrafts = e.target.checked; renderAll(); });

document.getElementById('changePwBtn').addEventListener('click', ()=>{
  document.getElementById('pwCurrent').value=''; document.getElementById('pwNew').value='';
  document.getElementById('pwErr').style.display='none';
  openModal('pwModal');
});
document.getElementById('doChangePw').addEventListener('click', async ()=>{
  const currentPassword = document.getElementById('pwCurrent').value;
  const newPassword = document.getElementById('pwNew').value;
  try{
    await api('/api/auth/change-password', { method:'POST', body: JSON.stringify({currentPassword, newPassword}) });
    closeModal('pwModal');
    alert('Password updated.');
  }catch(err){
    document.getElementById('pwErr').textContent = err.message;
    document.getElementById('pwErr').style.display='block';
  }
});

/* ---------------- CV upload ---------------- */
document.getElementById('uploadCvBtn').addEventListener('click', ()=> document.getElementById('cvFileInput').click());
document.getElementById('cvFileInput').addEventListener('change', async (e)=>{
  const file = e.target.files[0]; if(!file) return;
  const fd = new FormData(); fd.append('file', file);
  try{
    const res = await fetch('/api/admin/upload', { method:'POST', credentials:'include', body: fd });
    const data = await res.json();
    if(!res.ok) throw new Error(data.error);
    await api('/api/admin/settings/cv', { method:'PUT', body: JSON.stringify({ value: { url: data.url } }) });
    settings.cv = { url: data.url };
    renderProfile();
    alert('CV uploaded and published.');
  }catch(err){ alert('Upload failed: ' + err.message); }
  e.target.value='';
});

/* ---------------- generic item editor ---------------- */
let currentEdit = { collection:null, id:null, pendingImageFile:null, parentId:null };
window.openItemModal = function(collection, id, parentId){
  parentId = parentId || null;
  const items = cache[collection]||[];
  const item = id ? items.find(x=>x.id===id) : null;
  currentEdit = { collection, id, pendingImageFile:null, parentId };
  document.getElementById('itemModalTitle').textContent = id ? `Edit ${collection}` : `Add ${collection}`;
  const defaultPublished = collection==='datasets' ? false : true;
  document.getElementById('itemPublished').checked = item ? item.published : defaultPublished;
  const schema = SCHEMAS[collection];
  const data = item ? item.data : {};
  document.getElementById('itemFields').innerHTML = schema.map(f=>{
    const val = data[f.key];
    if(f.type==='text') return `<div class="field"><label>${esc(f.label)}</label><input data-key="${f.key}" data-type="text" value="${esc(val||'')}"></div>`;
    if(f.type==='textarea') return `<div class="field"><label>${esc(f.label)}</label><textarea data-key="${f.key}" data-type="textarea">${esc(val||'')}</textarea></div>`;
    if(f.type==='list') return `<div class="field"><label>${esc(f.label)}</label><textarea data-key="${f.key}" data-type="list">${esc((val||[]).join('\n'))}</textarea></div>`;
    if(f.type==='csv') return `<div class="field"><label>${esc(f.label)}</label><input data-key="${f.key}" data-type="csv" value="${esc((val||[]).join(', '))}"></div>`;
    if(f.type==='checkbox') return `<div class="field"><label class="checkfield"><input type="checkbox" data-key="${f.key}" data-type="checkbox" ${val?'checked':''}> ${esc(f.label)}</label></div>`;
    if(f.type==='select') return `<div class="field"><label>${esc(f.label)}</label><select data-key="${f.key}" data-type="text">${f.options.map(o=>`<option ${o===val?'selected':''}>${esc(o)}</option>`).join('')}</select></div>`;
    if(f.type==='image') return `<div class="field"><label>${esc(f.label)}</label>
      <input type="file" accept="image/*,application/pdf" data-imgkey="${f.key}">
      <input type="hidden" data-key="${f.key}" data-type="text" value="${esc(val||'')}">
      ${val?`<img src="${esc(val)}" style="max-width:140px;border-radius:8px;border:1px solid var(--border);display:block;margin-top:8px;">`:''}
    </div>`;
    return '';
  }).join('');
  document.querySelectorAll('#itemFields input[type=file][data-imgkey]').forEach(inp=>{
    inp.addEventListener('change', e=>{
      const file = e.target.files[0]; if(!file) return;
      currentEdit.pendingImageFile = { key: inp.dataset.imgkey, file };
    });
  });
  document.getElementById('deleteItemBtn').style.display = id ? '' : 'none';
  openModal('itemModal');
};
async function afterChildMutation(collection){
  if(DASHBOARD_CHILD_COLLECTIONS.includes(collection) && currentDashboardId){
    await refreshDashboardModal();
  }
}
document.getElementById('deleteItemBtn').addEventListener('click', async ()=>{
  if(!currentEdit.id) return;
  if(!confirm('Delete this item?')) return;
  const { collection, id } = currentEdit;
  await api(`/api/admin/${collection}/${id}`, { method:'DELETE' });
  closeModal('itemModal');
  await loadAll(); renderAll();
  await afterChildMutation(collection);
});
document.getElementById('saveItemBtn').addEventListener('click', async ()=>{
  const { collection, id, pendingImageFile, parentId } = currentEdit;
  const data = {};
  document.querySelectorAll('#itemFields [data-key]').forEach(el=>{
    const key = el.dataset.key, type = el.dataset.type;
    if(type==='checkbox') data[key] = el.checked;
    else if(type==='list') data[key] = el.value.split('\n').map(s=>s.trim()).filter(Boolean);
    else if(type==='csv') data[key] = el.value.split(',').map(s=>s.trim()).filter(Boolean);
    else data[key] = el.value;
  });
  if(pendingImageFile){
    const fd = new FormData(); fd.append('file', pendingImageFile.file);
    try{
      const res = await fetch('/api/admin/upload', { method:'POST', credentials:'include', body: fd });
      const up = await res.json();
      if(!res.ok) throw new Error(up.error);
      data[pendingImageFile.key] = up.url;
    }catch(err){ alert('Image upload failed: ' + err.message); return; }
  }
  const published = document.getElementById('itemPublished').checked;
  try{
    if(id) await api(`/api/admin/${collection}/${id}`, { method:'PUT', body: JSON.stringify({ data, published }) });
    else await api(`/api/admin/${collection}`, { method:'POST', body: JSON.stringify({ data, published, parent_id: parentId, display_order: (cache[collection]||[]).length }) });
  }catch(err){ alert('Save failed: ' + err.message); return; }
  closeModal('itemModal');
  await loadAll(); renderAll();
  await afterChildMutation(collection);
});
[...SECTIONS, ...ADMIN_ONLY_SECTIONS].forEach(col=>{
  const btn = document.getElementById(`addBtn-${col}`);
  if(btn) btn.addEventListener('click', ()=> openItemModal(col, null));
});

/* ---------------- mobile nav ---------------- */
document.getElementById('burgerBtn').addEventListener('click', ()=> document.getElementById('mobileMenu').classList.toggle('open'));
document.querySelectorAll('#mobileMenu a').forEach(a=> a.addEventListener('click', ()=> document.getElementById('mobileMenu').classList.remove('open')));

/* ---------------- init ---------------- */
(async function init(){
  try{
    const me = await api('/api/auth/me');
    isAdmin = !!me.isAdmin;
  }catch(e){ isAdmin = false; }
  await loadAll();
  renderAll();
})();
