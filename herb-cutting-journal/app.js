const herbs={mugwort:'艾草',mint:'薄荷',marigold:'芳香萬壽菊'};
const conditions=['挺立','冒新芽','有點萎垂','部分葉片變黃','其他'];
const waters=['有澆水','有換水','沒有澆水或換水'];
const apiOrigin=document.querySelector('meta[name="journal-api-origin"]')?.content ?? '';
const pages=Boolean(apiOrigin);
const teacher=pages ? new URLSearchParams(location.search).get('view')==='teacher' : location.pathname==='/teacher';
const studentPage=pages ? './' : '/';
const teacherPage=pages ? './?view=teacher' : '/teacher';
const sessionKey='mimi-cream-farm.herb-journal.'+(teacher ? 'teacher' : 'student');
let sessionToken='';
function updateToken(token) {
  sessionToken=token;
  try {
    const storage=teacher ? sessionStorage : localStorage;
    if (token) storage.setItem(sessionKey,token);
    else storage.removeItem(sessionKey);
  } catch {
    // The current page still works if the browser blocks storage.
  }
}
if (pages) {
  try { sessionToken=(teacher ? sessionStorage : localStorage).getItem(sessionKey) ?? ''; }
  catch {}
}
let photoObserver, photoRequests;
const displayedPhotos=new Set();
const main=document.querySelector('#main');
const nav=document.querySelector('#top-nav');
const notice=document.querySelector('#toast');
let user,today='',records=[],students=[],detail=null,screen='home',plant='mugwort',day='';
let first='',second='',search='',status='',accessMode='start',toastTimer,refreshTimer;
let upload=null,previewUrl='',uploadJob=null;
let mailboxCode='',mailboxSaved=true,mailboxRequest=0,pendingLetters=0;
const letterTime=new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'});
const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const date=value=>value ? value.replaceAll('-','/') : '—';
const photo=id=>'/api/photos/'+encodeURIComponent(id);
const photoSource=id=>`data-journal-photo="${esc(id)}"`;
const photoFeedback='<span class="photo-feedback" role="status"></span><button class="photo-retry" type="button" data-action="retry-photo" hidden>重試</button>';

const label=key=>herbs[key];
const options=(items,selected)=>items.map(([key,text,disabled])=>`<option value="${esc(key)}"${key===selected?' selected':''}${disabled?' disabled':''}>${esc(text)}</option>`).join('');
const herbsOptions=selected=>options(Object.entries(herbs),selected);
const button=(text,action,extra='',primary=false)=>`<button type="button" class="button${primary?'':' light'}" data-action="${action}" ${extra}>${text}</button>`;
const submit=text=>`<button type="submit" class="button">${text}</button>`;
const errorBox='<p class="error" role="alert"></p>';

function apiFetch(path,options={}) {
  const headers=new Headers(options.headers);
  if (pages && sessionToken) headers.set('X-Herb-Session',sessionToken);
  return fetch(apiOrigin+path,{cache:'no-store',...options,headers,credentials:pages ? 'omit' : 'same-origin'});
}
async function api(path,options={}) {
  const response=await apiFetch('/api'+path,options);
  const result=await response.json().catch(()=>({}));
  if (!response.ok) {
    throw Object.assign(new Error(result.error||'連線失敗，請稍後再試。'),{status:response.status});
  }
  if (pages && typeof result.sessionToken==='string') {
    updateToken(result.sessionToken);
    delete result.sessionToken;
  }
  return result;
}
const post=(path,data)=>api(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
function toast(message) {
  clearTimeout(toastTimer);
  notice.textContent=message;
  notice.hidden=false;
  toastTimer=setTimeout(()=>{notice.hidden=true;},4300);
}
async function loadPhoto(image,signal) {
  const id=image.dataset.journalPhoto;
  const frame=image.closest('.journal-photo');
  const message=frame.querySelector('.photo-feedback');
  const retry=frame.querySelector('.photo-retry');
  const request=new AbortController();
  const abort=()=>request.abort();
  if (signal.aborted || !id) return;
  signal.addEventListener('abort',abort,{once:true});
  const timeout=setTimeout(abort,15000);
  const current=()=>!signal.aborted && image.isConnected && image.dataset.journalPhoto===id;
  message.textContent='載入照片中';
  retry.hidden=true;
  try {
    const response=await apiFetch(photo(id),{signal:request.signal});
    if (!response.ok || response.headers.get('Content-Type')?.split(';')[0]!=='image/jpeg') {
      throw new Error('無法載入照片。');
    }
    const blob=await response.blob();
    if (!current()) return;
    const url=URL.createObjectURL(blob);
    displayedPhotos.add(url);
    image.src=url;
    const link=image.closest('a[data-journal-zoom]');
    if (link) link.href=url;
    message.textContent='';
  } catch {
    if (current()) {
      message.textContent=request.signal.aborted ? '照片讀取較慢' : '照片載入失敗';
      retry.hidden=false;
    }
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener('abort',abort);
  }
}
function paint(html) {
  photoObserver?.disconnect();
  photoRequests?.abort();
  displayedPhotos.forEach(url=>URL.revokeObjectURL(url));
  displayedPhotos.clear();
  main.innerHTML=html;
  main.setAttribute('aria-busy','false');
  const signal=(photoRequests=new AbortController()).signal;
  const photos=main.querySelectorAll('img[data-journal-photo]');
  photoObserver=new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      photoObserver.unobserve(entry.target);
      loadPhoto(entry.target,signal);
    }
  },{rootMargin:'150px'});
  for (const image of photos) {
    if (image.loading==='lazy') photoObserver.observe(image);
    else loadPhoto(image,signal);
  }
}
function top() {
  nav.className='row';
  if (teacher) nav.innerHTML=`<a class="button light" href="${studentPage}">學生首頁</a>`+(user?.role==='teacher'?button('登出','logout'):'');
  else if (user?.role==='student') nav.innerHTML=button('登出','logout');
  else nav.innerHTML=`<a class="button light" href="${teacherPage}">教師儀表板</a>`;
}
function gate(errorMessage='',name='') {
  if (teacher) {
    paint(`<section class="panel gate"><h1>教師儀表板</h1><p class="subtitle">查看觀察紀錄與回覆學生來信。</p>
      <form id="teacher-form" class="gate-form"><label for="entry">教師登入密碼</label>
      <div class="input-row"><input id="entry" name="entry" type="password" inputmode="numeric" required autocomplete="current-password">${submit('登入')}</div>${errorBox}</form></section>`);
    return;
  }
  const creating=accessMode==='start';
  const legacy=accessMode==='legacy';
  paint(`<section class="hero"><div class="hero-copy">
    <h1>香草扦插<br>觀察日記</h1><p>每天幫帶回家的香草拍一張照。有了兩天的照片，就能放在一起，看看葉子和新芽有什麼變化。</p></div>
    <figure class="hero-art" aria-hidden="true"><img src="${new URL('./garden.webp',import.meta.url).href}" alt="" fetchpriority="high"></figure></section>
    <section class="panel landing">
      <h2>${creating?'第一次使用':legacy?'用舊紀錄碼登入':'登入日記'}</h2>
      <form id="student-form" class="gate-form"><label for="entry">${legacy?'個人紀錄碼':'姓名'}</label>
      <div class="input-row"><input id="entry" name="entry" required maxlength="${legacy?34:24}"
      autocomplete="${legacy?'off':'nickname'}" value="${esc(legacy?'':name)}">${submit(creating?'建立日記':'登入')}</div>
      <p class="error" role="alert">${esc(errorMessage)}</p></form>
      <button type="button" class="text-button" data-action="gate" data-mode="${creating||legacy?'login':'start'}">
        ${creating?'已有日記，用姓名登入':legacy?'返回姓名登入':'第一次使用，建立日記'}</button>
    </section>`);
}

function title(kicker,heading,sub='',actions='') {
  return `<div class="app-title"><div><span class="kicker">${kicker}</span><h1>${heading}</h1>${sub?'<p>'+sub+'</p>':''}</div><div class="row">${actions}</div></div>`;
}
function studentFrame(content) {
  const tabs=[['home','我的日記'],['record','新增紀錄'],['compare','比較照片'],['letters','寫信問老師']];
  paint(title('我的香草園',esc(user.name)+'的觀察日記',date(today))+
    `<nav class="tabs" aria-label="日記功能">${tabs.map(([key,text])=>`<button type="button" data-action="tab"
    data-screen="${key}"${screen===key?' aria-current="page"':''}>${text}</button>`).join('')}</nav>`+content);
}
function details(item) {
  return esc([item.height==null?null:item.height+' 公分',item.leaves==null?null:item.leaves+' 片葉',item.condition,item.water].filter(Boolean).join(' · '));
}
function empty(heading,text,action='') {
  return `<div class="empty"><strong>${heading}</strong><p>${text}</p>${action}</div>`;
}
function recordList(editable) {
  if (!records.length) return empty('還沒有觀察紀錄',editable?'拍下植物剛到家的樣子。':'這位學生還沒有上傳照片。',
    editable?button('新增第一筆','tab','data-screen="record"',true):'');
  return `<div class="list">${records.map(item=>`<article class="entry">
    <div class="journal-photo"><a data-journal-zoom target="_blank" rel="noopener" aria-label="放大 ${date(item.day)} 的${label(item.species)}照片">
    <img ${photoSource(item.id)} alt="" loading="lazy"></a>${photoFeedback}</div>
    <div><strong>${label(item.species)} · ${date(item.day)}</strong>
    ${details(item)?'<p>'+details(item)+'</p>':''}${item.note?'<p>'+esc(item.note)+'</p>':''}</div>
    ${editable?button('修改','edit',`data-plant="${item.species}" data-day="${item.day}"`):''}</article>`).join('')}</div>`;
}
function home() {
  const cards=Object.entries(herbs).map(([key,name])=>{
    const count=records.filter(item=>item.species===key).length;
    const thumbnail=new URL('./leaf-'+key+'.webp',import.meta.url).href;
    return `<article class="panel plant"><div class="row"><img class="plant-thumb" src="${thumbnail}" width="54" height="54" alt="" decoding="async">
      <div><h3>${name}</h3><p>${count} 筆紀錄</p></div></div>
      <div class="row actions">${button('記錄','tab',`data-screen="record" data-plant="${key}"`)}
      ${count>=2?button('比較','tab',`data-screen="compare" data-plant="${key}"`):''}</div></article>`;
  }).join('');
  return `<section class="cards" aria-label="植物種類">${cards}</section>
    <section class="panel"><h2 class="section-title">觀察紀錄</h2>${recordList(true)}</section>`;
}
function clearUpload() {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl='';
  upload=null;
  uploadJob=null;
}
function recordForm() {
  const item=records.find(record=>record.species===plant && record.day===(day||today));
  const choices=(values,selected)=>options([['','選填'],...values.map(value=>[value,value])],selected??'');
  const imageAttributes=previewUrl ? `src="${esc(previewUrl)}"` : item ? photoSource(item.id) : 'hidden';
  return `<section class="panel"><div class="section-title"><h2>${item?'修改這一天的紀錄':'新增觀察紀錄'}</h2>
    <p class="subtitle">同一種香草每天留一筆，也可以補記以前的觀察。</p></div>
    <form id="record-form" class="fields">
      <label class="field">植物<select name="species">${herbsOptions(plant)}</select></label>
      <label class="field">觀察日期<input name="day" type="date" value="${day||today}" min="2020-01-01" max="${today}" required></label>
      <div class="upload wide"><div><strong>植物照片</strong>
      <p class="muted">${item?'可以保留原照片，也能換一張。':'從同一面拍，之後更容易比較。'}</p><div class="row">
      <label class="button light file-button">拍一張<input type="file" accept="image/*" capture="environment" aria-label="拍攝植物照片"></label>
      <label class="button light file-button">從相簿選<input type="file" accept="image/*" aria-label="從相簿選照片"></label></div></div>
      <div class="journal-photo"><img id="preview" ${imageAttributes} alt="植物照片預覽">${photoFeedback}</div></div>
      <label class="field">高度（公分）<input type="number" name="height" min="0" max="300" step=".1" value="${esc(item?.height)}" placeholder="選填"></label>
      <label class="field">可數到的葉片數<input type="number" name="leaves" min="0" max="999" value="${esc(item?.leaves)}" placeholder="選填"></label>
      <label class="field">植物今天的樣子<select name="condition">${choices(conditions,item?.condition)}</select></label>
      <label class="field">澆水或換水情況<select name="water">${choices(waters,item?.water)}</select></label>
      <label class="field wide">我發現<textarea name="note" maxlength="500" rows="3" placeholder="例如頂端冒出兩片小葉子。">${esc(item?.note)}</textarea></label>
      <div class="wide">${errorBox}${submit(item?'儲存修改':'儲存觀察')}</div>
    </form></section>`;
}
const getDays=()=>records.filter(item=>item.species===plant);
function compared(item,caption) {
  return `<figure class="photo-card"><div class="journal-photo"><a data-journal-zoom target="_blank" rel="noopener" aria-label="放大 ${date(item.day)} 的照片">
    <img ${photoSource(item.id)} alt="${date(item.day)} 的${label(item.species)}"></a>${photoFeedback}</div>
    <figcaption><small>${caption}</small><h3>${date(item.day)}</h3>
    ${details(item)?'<p>'+details(item)+'</p>':''}${item.note?'<p>'+esc(item.note)+'</p>':''}</figcaption></figure>`;
}
function compare() {
  const items=getDays();
  if (!items.some(item=>item.day===first) || !items.some(item=>item.day===second)) {
    first=items[1]?.day??'';
    second=items[0]?.day??'';
  }
  const a=items.find(item=>item.day===first);
  const b=items.find(item=>item.day===second);
  const ready=Boolean(a&&b);
  const dayOptions=(selected,other)=>options(items.map(item=>[item.day,date(item.day),item.day===other]),selected);
  const deltas=ready?[['height','高度','公分'],['leaves','葉片數','片']].flatMap(([key,name,unit])=>{
    if (a[key]==null||b[key]==null) return [];
    const value=Number((b[key]-a[key]).toFixed(1));
    return name+(value===0?'相同':(value>0?'增加 ':'減少 ')+Math.abs(value)+' '+unit);
  }):[];
  return `<section class="panel"><div class="section-title"><h2>比較照片</h2>
    <p class="subtitle">選同一種香草的兩個日期，找找看有什麼變化。</p></div><div class="compare-controls">
    <label class="field">植物<select id="compare-plant">${herbsOptions(plant)}</select></label>
    ${ready?`<label class="field">第一張日期<select id="compare-first">${dayOptions(first,second)}</select></label>
      <label class="field">第二張日期<select id="compare-second">${dayOptions(second,first)}</select></label>`:''}</div>
    ${ready?`<div class="compare">${compared(a,'第一張')}${compared(b,'第二張')}</div>
      ${deltas.length?`<div class="delta"><strong>第二張相較於第一張</strong><p>${deltas.join(' · ')}</p></div>`:''}`:
      empty('再多記錄幾天，就能比較照片',label(plant)+'目前有 '+items.length+' 天的照片，需要至少兩天。',
      teacher?'':button('記錄這種香草','tab',`data-screen="record" data-plant="${plant}"`,true))}</section>`;
}
const mailboxKey=()=>sessionKey+'.mailbox.'+user.id;
const normalizeCode=value=>value.replace(/[\s-]/g,'').toLowerCase();

function saveMailbox(code) {
  mailboxCode=code;
  try {
    localStorage.setItem(mailboxKey(),code);
    mailboxSaved=true;
  } catch { mailboxSaved=false; }
}

function getMailbox() {
  if (mailboxCode) return mailboxCode;
  try { mailboxCode=localStorage.getItem(mailboxKey())||''; }
  catch {}
  if (!/^[0-9a-f]{32}$/.test(mailboxCode)) {
    const random=crypto.getRandomValues(new Uint8Array(16));
    saveMailbox(Array.from(random,value=>value.toString(16).padStart(2,'0')).join(''));
  }
  return mailboxCode;
}

function showMailboxCode() {
  document.querySelector('#mailbox-code').value=getMailbox().toUpperCase().match(/.{8}/g).join('-');
  document.querySelector('#mailbox-storage').hidden=mailboxSaved;
}

function letterCard(letter,forTeacher=false,open=false) {
  const replied=letter.replied_at!==null;
  const state=replied?'已回覆':forTeacher?'待回覆':'等老師回覆';
  const time=value=>`<time datetime="${esc(value)}">${letterTime.format(new Date(value))}</time>`;
  const reply=forTeacher
    ? `<form class="letter-form" data-reply-id="${esc(letter.id)}">
        <label class="field">老師的回覆<textarea name="reply" maxlength="1000" rows="3" required>${esc(letter.reply)}</textarea></label>
        ${errorBox}<div>${submit(replied?'更新回覆':'送出回覆')}</div>
      </form>`
    : replied
      ? `<div class="letter-reply"><h3>老師的回覆</h3><p class="letter-body">${esc(letter.reply)}</p>
          <p class="muted">${time(letter.replied_at)}</p></div>`
      : '';
  return `<details class="letter-card"${open?' open':''}><summary>
    <span class="letter-summary"><strong>${esc(letter.subject)}</strong>
      <span class="muted">${forTeacher?esc(letter.name)+' · ':''}${time(letter.created_at)}</span></span>
    <span class="letter-status${replied?' replied':''}">${state}</span></summary>
    <div class="letter-content"><p class="letter-body">${esc(letter.message)}</p>${reply}</div></details>`;
}

function writeLetterView() {
  return `<div class="letter-layout">
    <section class="panel"><h2>寫信問老師</h2>
      <form id="letter-form" class="letter-form">
        <label class="field">主旨<input name="subject" required maxlength="80" placeholder="例如：薄荷的葉子變黃了" autocomplete="off"></label>
        <label class="field">想問老師什麼？<textarea name="message" required maxlength="800" rows="5"></textarea></label>
        ${errorBox}<div>${submit('把信送給老師')}</div>
      </form>
    </section>
    <section class="panel" aria-labelledby="inbox-heading">
      <div class="letter-heading"><h2 id="inbox-heading">老師的回覆</h2>${button('重新整理','refresh-mailbox')}</div>
      <div id="student-inbox" class="letter-list"></div>
      <details class="mailbox-access"><summary>換裝置查看信件</summary>
        <p class="muted">先記下自己的信箱代碼。換手機或電腦後，用同一個姓名登入，再輸入代碼，就能打開原本的信箱。</p>
        <label class="field">我的信箱代碼<input id="mailbox-code" readonly spellcheck="false"></label>
        <p id="mailbox-storage" class="error" hidden>這個瀏覽器無法保留代碼，請先記下來。</p>
        <form id="mailbox-form" class="letter-form">
          <label class="field">輸入原本的信箱代碼<input name="code" autocomplete="off" spellcheck="false" maxlength="64" required></label>
          ${errorBox}<div>${submit('開啟原本的信箱')}</div>
        </form>
      </details>
    </section></div>`;
}

function showStudentLetters(list,letters) {
  list.innerHTML=letters.length ? letters.map(item=>letterCard(item,false,Boolean(item.reply))).join('')
    : '<p class="muted">寄信後，可以在這裡查看老師的回覆。</p>';
}

async function loadMailbox() {
  const list=document.querySelector('#student-inbox');
  const code=getMailbox();
  const request=++mailboxRequest;
  list.setAttribute('aria-busy','true');
  try {
    const {letters}=await post('/letters/inbox',{code});
    if (code===mailboxCode&&request===mailboxRequest) showStudentLetters(list,letters);
  } catch (failure) {
    if (code!==mailboxCode||request!==mailboxRequest) return;
    if (!list.hasChildNodes()) list.innerHTML=`<p class="error" role="alert">${esc(failure.message)}</p>`;
    else throw failure;
  } finally { if (request===mailboxRequest) list.setAttribute('aria-busy','false'); }
}

function studentView() {
  if (screen==='letters') {
    studentFrame(writeLetterView());
    showMailboxCode();
    return loadMailbox();
  }
  studentFrame(screen==='record'?recordForm():screen==='compare'?compare():home());
}
const short=id=>id.slice(0,5).toUpperCase();
function classRows() {
  const term=search.trim().toLowerCase();
  const result=students.filter(item=>(item.name.toLowerCase().includes(term)||short(item.id).toLowerCase().includes(term)) &&
    (!status || (status==='today'&&item.today) || (status==='empty'&&!item.count)));
  if (!result.length) return students.length?empty('找不到符合條件的學生','試試其他姓名或紀錄狀態。'):
    empty('還沒有學生建立日記','學生一輸入姓名，就會出現在這裡。');
  return `<div class="table-wrap"><table><thead><tr><th scope="col">學生</th><th scope="col">觀察紀錄</th><th scope="col">最近觀察</th><th scope="col">操作</th></tr></thead><tbody>
    ${result.map(item=>`<tr><td><strong>${esc(item.name)}</strong><small>編號 ${short(item.id)}</small></td><td>${item.count} 筆 · ${item.plants} 種</td>
    <td>${item.today?'<strong>今天已記錄</strong>':date(item.last_day)}</td>
    <td>${button('查看','student',`data-id="${item.id}" aria-label="查看${esc(item.name)}的日記"`)}</td></tr>`).join('')}</tbody></table></div>`;
}
function metrics() {
  return [['已建立日記',students.length],['今天已記錄',students.filter(item=>item.today).length],
    ['累計觀察',students.reduce((total,item)=>total+item.count,0)]]
    .map(([name,value])=>`<div class="metric panel"><p>${name}</p><strong>${value}</strong></div>`).join('');
}
function classView() {
  paint(title('民安國小香草園','教師儀表板',date(today)+' · 名單每 20 秒更新',
    button(teacherInboxLabel(),'teacher-letters','id="teacher-inbox-button"',true)+button('重新整理','refresh'))+
    `<section class="metrics" id="metrics" aria-label="班級概況">${metrics()}</section>
    <section class="panel"><h2 class="section-title">學生觀察進度</h2><div class="filters">
      <label class="field">搜尋姓名或編號<input id="search" type="search" placeholder="輸入姓名或編號" value="${esc(search)}"></label>
      <label class="field">紀錄狀態<select id="status">${options([['','全部學生'],['today','今天已記錄'],['empty','尚未上傳']],status)}</select></label>
    </div><div id="class-rows">${classRows()}</div></section>`);
}
const teacherInboxLabel=()=>pendingLetters ? `學生來信（${pendingLetters} 封待回覆）` : '學生來信';

async function openTeacherLetters() {
  const {letters}=await api('/teacher/letters');
  paint(title('教師儀表板','學生來信','',button('回學生名單','back')+button('重新整理','teacher-letters'))+
    `<section class="panel letter-list" aria-label="學生來信">${letters.length
      ? letters.map(item=>letterCard(item,true)).join('')
      : '<p class="muted">目前沒有學生來信。</p>'}</section>`);
}
function detailView() {
  paint(title('教師儀表板',esc(detail.name)+'的觀察日記','學生編號 '+short(detail.id)+' · '+records.length+' 筆紀錄',
    button('回學生名單','back')+button('更新紀錄','refresh-student'))+compare()+
    `<section class="panel detail-list"><h2 class="section-title">所有觀察紀錄</h2>${recordList(false)}</section>`);
}
async function loadRecords() { records=(await api('/observations')).observations; }
async function loadClass() {
  const result=await api('/classroom');
  today=result.today;
  students=result.students;
  pendingLetters=result.pendingLetters||0;
}
async function loadStudent(id,reset) {
  const data=await api('/classroom/'+encodeURIComponent(id));
  detail=data.student;
  records=data.observations;
  if (reset) {
    plant=Object.keys(herbs).find(key=>records.filter(item=>item.species===key).length>=2)||records[0]?.species||'mugwort';
    first=second='';
  }
  detailView();
}
function pollClass() {
  if (refreshTimer) return;
  refreshTimer=setInterval(async()=>{
    if (document.hidden||detail||!document.querySelector('#class-rows')) return;
    try {
      await loadClass();
      const list=document.querySelector('#class-rows');
      if (list&&!list.contains(document.activeElement)) {
        list.innerHTML=classRows();
        document.querySelector('#metrics').innerHTML=metrics();
        document.querySelector('#teacher-inbox-button').textContent=teacherInboxLabel();
      }
    } catch {}
  },20000);
}
async function compress(file) {
  if (file.size>35000000) throw new Error('請選擇小於 35 MB 的照片。');
  const url=URL.createObjectURL(file);
  try {
    const image=new Image();
    image.src=url;
    try { await image.decode(); }
    catch { throw new Error('這張照片格式無法讀取，請直接拍照或選擇 JPG、PNG 照片。'); }
    const canvas=document.createElement('canvas');
    const context=canvas.getContext('2d',{alpha:false});
    if (!context) throw new Error('目前無法處理照片，請換一張照片再試。');
    for (const [limit,quality] of [[1440,.85],[1080,.78],[800,.72]]) {
      const scale=Math.min(1,limit/Math.max(image.naturalWidth,image.naturalHeight));
      canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
      context.fillStyle='#fff';
      context.fillRect(0,0,canvas.width,canvas.height);
      context.drawImage(image,0,0,canvas.width,canvas.height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
      if (blob&&blob.size<=1200000) return blob;
    }
    throw new Error('請選擇較小的照片。');
  } finally { URL.revokeObjectURL(url); }
}

document.addEventListener('submit',async event=>{
  const form=event.target;
  const replyId=form.dataset.replyId;
  if (!replyId&&!['student-form','teacher-form','record-form','letter-form','mailbox-form'].includes(form.id)) return;
  event.preventDefault();
  const send=form.querySelector('button[type=submit]');
  if (send.disabled) return;
  const error=form.querySelector('.error');
  const data=new FormData(form);
  const switchAccess=main.querySelector('[data-action=gate]');
  const otherLetterForm=form.id==='letter-form'?'mailbox-form':form.id==='mailbox-form'?'letter-form':'';
  const otherSend=otherLetterForm&&main.querySelector(`#${otherLetterForm} button[type=submit]`);
  send.disabled=true;
  if (switchAccess) switchAccess.disabled=true;
  if (otherSend) otherSend.disabled=true;
  error.textContent='';
  try {
    if (form.id==='student-form') {
      const entry=data.get('entry');
      const endpoint=accessMode==='start'?'/student/start':'/student/login';
      const credentials=accessMode==='legacy'?{code:entry}:{name:entry};
      user=await post(endpoint,credentials);
      await loadRecords();
      top();
      studentView();
    } else if (form.id==='teacher-form') {
      user=await post('/teacher/login',{code:data.get('entry')});
      await loadClass();
      top();
      classView();
      pollClass();
    } else if (form.id==='letter-form') {
      const subject=data.get('subject').trim();
      const message=data.get('message').trim();
      const draft=JSON.stringify([subject,message]);
      if (form.dataset.draft!==draft) {
        form.dataset.draft=draft;
        form.dataset.letterId=crypto.randomUUID();
      }
      await post('/letters',{id:form.dataset.letterId,code:getMailbox(),subject,message});
      form.reset();
      delete form.dataset.draft;
      toast('信已送給老師。');
      if (form.isConnected) await loadMailbox().catch(failure=>{ error.textContent=failure.message; });
    } else if (form.id==='mailbox-form') {
      const code=normalizeCode(data.get('code'));
      const {letters}=await post('/letters/inbox',{code});
      if (!letters.length) throw new Error('找不到這個信箱的信件，請再確認代碼。');
      saveMailbox(code);
      if (form.isConnected) {
        showMailboxCode();
        showStudentLetters(main.querySelector('#student-inbox'),letters);
        form.reset();
      }
      toast('已開啟原本的信箱。');
    } else if (replyId) {
      await post('/teacher/letters/'+encodeURIComponent(replyId),{reply:data.get('reply')});
      const badge=form.closest('.letter-card').querySelector('.letter-status');
      badge.textContent='已回覆';
      badge.classList.add('replied');
      send.textContent='更新回覆';
      toast('已儲存回覆，學生可以在日記裡查看。');
    } else {
      if (uploadJob) upload=await uploadJob;
      if (upload) data.set('photo',upload,'observation.jpg');
      await api('/observations',{method:'POST',body:data});
      await loadRecords();
      clearUpload();
      screen='home';
      studentView();
      toast('已儲存這一天的觀察。');
    }
  } catch (failure) {
    if (form.id==='student-form' && failure.status===409 && accessMode!=='legacy') {
      const creating=accessMode==='start';
      accessMode=creating?'login':'legacy';
      gate(failure.message,creating?data.get('entry'):'');
      document.querySelector('#entry').focus();
    } else {
      error.textContent=failure.message;
    }
  } finally {
    send.disabled=false;
    if (switchAccess) switchAccess.disabled=false;
    if (otherSend) otherSend.disabled=false;
  }
});
document.addEventListener('input',event=>{
  if (event.target.id!=='search') return;
  search=event.target.value;
  document.querySelector('#class-rows').innerHTML=classRows();
});
document.addEventListener('change',async event=>{
  const input=event.target;
  if (input.type==='file'&&input.form?.id==='record-form') {
    if (!input.files[0]) return;
    const form=input.form;
    const error=form.querySelector('.error');
    error.textContent='';
    const job=compress(input.files[0]);
    uploadJob=job;
    try {
      const blob=await job;
      if (job!==uploadJob) return;
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      upload=blob;
      previewUrl=URL.createObjectURL(blob);
      const image=form.querySelector('#preview');
      delete image.dataset.journalPhoto;
      const frame=image.closest('.journal-photo');
      frame.querySelector('.photo-feedback').textContent='';
      frame.querySelector('.photo-retry').hidden=true;
      image.src=previewUrl;
      image.hidden=false;
    } catch (failure) { if (job===uploadJob) error.textContent=failure.message; }
    finally { if (job===uploadJob) uploadJob=null; input.value=''; }
  } else if (input.form?.id==='record-form'&&['species','day'].includes(input.name)) {
    if (!input.value||!input.validity.valid) return;
    const existing=records.some(item=>item.species===plant&&item.day===(day||today));
    const data=new FormData(input.form);
    plant=data.get('species');
    day=data.get('day');
    const target=records.some(item=>item.species===plant&&item.day===day);
    if (existing||target) { clearUpload(); studentView(); }
  } else if (input.id.startsWith('compare-')) {
    if (input.id==='compare-plant') { plant=input.value; first=second=''; }
    if (input.id==='compare-first') first=input.value;
    if (input.id==='compare-second') second=input.value;
    if (teacher) detailView(); else studentView();
    document.getElementById(input.id)?.focus();
  } else if (input.id==='status') {
    status=input.value;
    document.querySelector('#class-rows').innerHTML=classRows();
  }
});
document.addEventListener('click',async event=>{
  const actionButton=event.target.closest('button[data-action]');
  if (!actionButton) return;
  const {action,screen:target,plant:key,day:edit,id}=actionButton.dataset;
  actionButton.disabled=true;
  try {
    if (action==='gate') { accessMode=actionButton.dataset.mode; gate(); document.querySelector('#entry').focus(); }
    else if (action==='retry-photo') {
      const image=actionButton.closest('.journal-photo').querySelector('img');
      await loadPhoto(image,photoRequests.signal);
    } else if (action==='logout') {
      if (pages) updateToken('');
      else await post('/logout',{});
      location.reload();
    }
    else if (action==='edit'||action==='tab') {
      clearUpload();
      screen=action==='edit'?'record':target;
      plant=key||plant;
      if (screen==='compare'&&!key&&getDays().length<2) {
        plant=Object.keys(herbs).find(type=>records.filter(item=>item.species===type).length>=2)||plant;
      }
      day=edit||'';
      first=second='';
      await studentView();
    } else if (action==='refresh-mailbox') {
      await loadMailbox();
    } else if (action==='teacher-letters') {
      await openTeacherLetters();
    } else if (action==='refresh'||action==='back') {
      await loadClass();
      detail=null;
      classView();
    } else if (action==='student'||action==='refresh-student') {
      await loadStudent(id||detail.id,action==='student');
      if (action==='student') scrollTo(0,0);
    }
  } catch (failure) { toast(failure.message); }
  finally { actionButton.disabled=false; }
});
try {
  const session=await api('/session');
  user=session.user;
  if (pages && !user && sessionToken) updateToken('');
  today=session.today;
  top();
  if (teacher&&user?.role==='teacher') {
    await loadClass();
    classView();
    pollClass();
  } else if (!teacher&&user?.role==='student') {
    await loadRecords();
    studentView();
  } else gate();
} catch (error) {
  paint(`<section class="panel gate"><h1>暫時無法開啟</h1><p class="subtitle">${esc(error.message)}</p><p><a href="${teacher ? teacherPage : studentPage}">重新整理</a></p></section>`);
}
