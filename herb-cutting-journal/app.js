const herbs={mugwort:'艾草',mint:'薄荷',marigold:'芳香萬壽菊'};
const conditions=['挺立','冒新芽','有點萎垂','部分葉片變黃','其他'];
const waters=['有澆水','有換水','沒有澆水或換水'];
const apiUrl=document.querySelector('meta[name="journal-api-url"]').content;
const teacher=new URLSearchParams(location.search).get('view')==='teacher';
const studentPage='./';
const teacherPage='./?view=teacher';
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
try { sessionToken=(teacher ? sessionStorage : localStorage).getItem(sessionKey) ?? ''; }
catch {}
let photoObserver, photoRequests;
const displayedPhotos=new Set();
const recentPhotos=new Map();
const main=document.querySelector('#main');
const nav=document.querySelector('#top-nav');
const notice=document.querySelector('#toast');
let user,today='',records=[],students=[],detail=null,screen='home',plant='mugwort',day='';
let growthPlant='',canDeleteObservation=false;
let first='',second='',firstPhoto='',secondPhoto='',search='',status='',toastTimer,refreshTimer;
let uploads=[],uploadJob=null;
const maxPhotosPerSave=6;
let mailboxCode='',mailboxSaved=true,mailboxRequest=0,replyNoticeRequest=0,pendingLetters=0,pendingPhotos=0,classRequest=0;
const letterTime=new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'});
const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const date=value=>value ? value.replaceAll('-','/') : '—';
const photoSource=id=>`data-journal-photo="${esc(id)}"`;
const photoFeedback='<span class="photo-feedback" role="status"></span><button class="photo-retry" type="button" data-action="retry-photo" hidden>再試一次</button>';

const newPlant='other';
const customPrefix='other:';
const plantKey=item=>item.species==='other'?customPrefix+item.plant_name:item.species;
const customPlant=key=>key.startsWith(customPrefix);
const label=key=>customPlant(key)?key.slice(customPrefix.length):herbs[key]??'其他植物';
const photoEntries=item=>item?.photos??(item?[{id:item.id,photo_withdrawn:item.photo_withdrawn,photo_version:item.photo_version}]:[]);
const shownPhotos=item=>photoEntries(item).filter(photo=>!photo.photo_withdrawn);
function plantChoices(includeNew=false) {
  const entries=new Map(Object.entries(herbs));
  for (const item of records) if (item.species==='other') entries.set(plantKey(item),item.plant_name);
  if (customPlant(plant)) entries.set(plant,label(plant));
  if (includeNew) entries.set(newPlant,'其他（自己填名稱）');
  return [...entries];
}
const options=(items,selected)=>items.map(([key,text,disabled])=>`<option value="${esc(key)}"${key===selected?' selected':''}${disabled?' disabled':''}>${esc(text)}</option>`).join('');

const button=(text,action,extra='',primary=false)=>`<button type="button" class="button${primary?'':' light'}" data-action="${action}" ${extra}>${text}</button>`;
const submit=text=>`<button type="submit" class="button">${text}</button>`;
const errorBox='<p class="error" role="alert"></p>';

async function api(path,{method='GET',data,signal}={}) {
  let response;
  try {
    response=await fetch(apiUrl,{method:'POST',credentials:'omit',cache:'no-store',
      headers:{'Content-Type':'text/plain;charset=UTF-8'},signal:signal??AbortSignal.timeout(65000),
      body:JSON.stringify({channel:'herb-journal',path:'/api'+path,method,token:sessionToken,data})});
  } catch {
    throw new Error('日記暫時連不上，請稍後再試。');
  }
  const reply=await response.json().catch(()=>null);
  if (!response.ok || !reply || reply.status!==200) {
    throw Object.assign(new Error(reply?.data?.error||'連線失敗，請稍後再試。'),{status:reply?.status??response.status});
  }
  const result=reply.data;
  if (typeof result.sessionToken==='string') {
    updateToken(result.sessionToken);
    delete result.sessionToken;
  }
  return result;
}
const post=(path,data)=>api(path,{method:'POST',data});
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
  const timeout=setTimeout(abort,22000);
  const current=()=>!signal.aborted && image.isConnected && image.dataset.journalPhoto===id;
  message.textContent='正在打開照片…';
  retry.hidden=true;
  try {
    let blob=recentPhotos.get(id);
    if (!blob) {
      const {image:encoded}=await api('/photos/'+encodeURIComponent(id),{signal:request.signal});
      const bytes=Uint8Array.from(atob(encoded),character=>character.charCodeAt(0));
      blob=new Blob([bytes],{type:'image/jpeg'});
      recentPhotos.set(id,blob);
      if (recentPhotos.size>18) recentPhotos.delete(recentPhotos.keys().next().value);
    }
    if (!current()) return;
    const url=URL.createObjectURL(blob);
    displayedPhotos.add(url);
    image.src=url;
    const link=image.closest('a[data-journal-zoom]');
    if (link) link.href=url;
    message.textContent='';
  } catch {
    if (current()) {
      message.textContent=request.signal.aborted ? '這張照片等得有點久' : '這張照片沒能打開';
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
function gate() {
  if (teacher) {
    paint(`<section class="panel gate"><h1>教師儀表板</h1><p class="subtitle">看學生的觀察，也可以回信給他們。</p>
      <form id="teacher-form" class="gate-form"><label for="entry">教師密碼</label>
      <div class="input-row"><input id="entry" name="entry" type="password" inputmode="numeric" required autocomplete="current-password">${submit('登入')}</div>${errorBox}</form></section>`);
    return;
  }
  paint(`<section class="hero"><div class="hero-copy">
    <h1>香草扦插<br>觀察日記</h1><p>幫你的香草拍張照。過幾天再比一比，看看哪裡冒出了新芽。</p></div>
    <figure class="hero-art" aria-hidden="true"><img src="${new URL('./garden.webp',import.meta.url).href}" alt="" fetchpriority="high"></figure></section>
    <section class="panel landing">
      <h2>我的觀察日記</h2>
      <form id="student-form" class="gate-form">
        <label for="entry">你的姓名</label>
        <input id="entry" name="entry" required maxlength="24" autocomplete="nickname">
        <div class="row access-actions">
          <button type="submit" class="button" name="action" value="login">登入日記</button>
          <button type="submit" class="button light" name="action" value="start">建立新日記</button>
        </div>${errorBox}
      </form>
      <details id="legacy-access" hidden><summary>用舊紀錄碼登入</summary>
        <form id="legacy-form" class="gate-form">
          <label for="legacy-entry">個人紀錄碼</label>
          <div class="input-row"><input id="legacy-entry" name="entry" required maxlength="34" autocomplete="off">${submit('登入')}</div>
          ${errorBox}
        </form>
      </details>
    </section>`);
}

function title(kicker,heading,sub='',actions='') {
  return `<div class="app-title"><div>${kicker?'<span class="kicker">'+kicker+'</span>':''}<h1>${heading}</h1>${sub?'<p>'+sub+'</p>':''}</div>${actions?'<div class="row">'+actions+'</div>':''}</div>`;
}
function studentFrame(content) {
  const tabs=[['home','我的日記'],['record','記一筆'],['compare','比照片'],['letters','寫信問老師']];
  paint(title('',esc(user.name)+'的觀察日記',date(today))+
    `<nav class="tabs" aria-label="日記功能">${tabs.map(([key,text])=>`<button type="button" data-action="tab"
    data-screen="${key}"${screen===key?' aria-current="page"':''}>${text}</button>`).join('')}</nav>`+content);
}
function details(item) {
  return esc([item.height==null?null:item.height+' 公分',item.leaves==null?null:item.leaves+' 片葉',item.condition,item.water].filter(Boolean).join(' · '));
}
function empty(heading,text,action='') {
  return `<div class="empty"><strong>${heading}</strong>${text?'<p>'+text+'</p>':''}${action}</div>`;
}
function photoTile(photo,alt,lazy=true) {
  return `<div class="journal-photo"><a data-journal-zoom target="_blank" rel="noopener" aria-label="放大${esc(alt)}照片">
    <img ${photoSource(photo.id)} alt="${esc(alt)}"${lazy?' loading="lazy"':''}></a>${photoFeedback}</div>`;
}

function recordList(editable) {
  if (!records.length) return empty('還沒有紀錄',editable?'拍下植物剛到家的樣子吧！':'這位學生還沒寫下第一筆。',
    editable?button('記下第一天','tab','data-screen="record"',true):'');
  return `<div class="list">${records.map(item=>{
    const key=plantKey(item);
    const photos=shownPhotos(item);
    const editButton=editable?button('改紀錄或照片','edit',`data-plant="${esc(key)}" data-day="${item.day}"`):'';
    const deleteButton=editable&&teacher&&canDeleteObservation?button('刪除紀錄','delete-observation',
      `data-id="${esc(item.id)}" aria-label="刪除 ${esc(label(key))} ${date(item.day)} 的紀錄"`):'';
    return `<article class="entry gallery-entry">
      <div><strong>${esc(label(key))} · ${date(item.day)}</strong>
      ${details(item)?'<p>'+details(item)+'</p>':''}${item.note?'<p>'+esc(item.note)+'</p>':''}</div>
       ${deleteButton?`<div class="row entry-actions">${editButton}${deleteButton}</div>`:editButton}
      <div class="entry-gallery">${photos.length?photos.map((photo,i)=>photoTile(photo,`${label(key)} 第 ${i+1} 張`)).join('')
        :'<span class="muted withdrawn-photo">照片已撤回</span>'}</div></article>`;
  }).join('')}</div>`;
}
function home() {
  const cards=plantChoices().filter(([key])=>!customPlant(key)||records.some(item=>plantKey(item)===key)).map(([key,name])=>{
    const entries=records.filter(item=>plantKey(item)===key);
    const thumbnail=!customPlant(key)?`<img class="plant-thumb" src="${new URL('./leaf-'+key+'.webp',import.meta.url).href}" width="54" height="54" alt="" decoding="async">`:'';
    return `<article class="panel plant"><div class="row">${thumbnail}
      <div><h3>${esc(name)}</h3><p>${entries.length} 筆紀錄</p></div></div>
      <div class="row actions">${button('記錄','tab',`data-screen="record" data-plant="${esc(key)}"`)}
      ${entries.filter(item=>shownPhotos(item).length).length>=2?button('比照片','tab',`data-screen="compare" data-plant="${esc(key)}"`):''}</div></article>`;
  }).join('');
  return `<div id="reply-notice" role="status"></div><section class="cards" aria-label="植物種類">${cards}
    <article class="panel plant"><h3>其他植物</h3><div class="row actions">${button('記錄其他植物','tab','data-screen="record" data-plant="other"')}</div></article></section>
    <section class="panel"><h2 class="section-title">觀察紀錄</h2>${recordList(true)}</section>`;
}
function clearUpload() {
  for (const image of uploads) URL.revokeObjectURL(image.url);
  uploads=[];
  uploadJob=null;
}
const currentRecord=()=>records.find(item=>plantKey(item)===plant&&item.day===(day||today));
function uploadPreviews() {
  return uploads.map((image,index)=>`<figure class="upload-item"><img src="${esc(image.url)}" alt="待儲存照片 ${index+1}">
    <figcaption>${button('取消這張','unpick-photo',`data-id="${image.token}" aria-label="取消待儲存照片 ${index+1}"`)}</figcaption></figure>`).join('');
}
function savedPreviews(item) {
  return photoEntries(item).map((photo,index)=>{
    const label=`第 ${index+1} 張照片`;
    return `<figure class="upload-item">${photo.photo_withdrawn?'<span class="muted withdrawn-photo">照片已撤回</span>':photoTile(photo,label)}
      <figcaption>${button(photo.photo_withdrawn?'恢復':'撤回','toggle-photo',
      `data-id="${esc(photo.id)}" data-version="${photo.photo_version}" data-withdrawn="${photo.photo_withdrawn}" aria-label="${photo.photo_withdrawn?'恢復':'撤回'}${label}"`)}</figcaption></figure>`;
  }).join('');
}
function recordPhoto(item) {
  return `<div class="upload wide"><div><strong>植物照片</strong>
      <p class="muted">可以拍好幾張，也能從相簿一次選 6 張。從同一面拍，之後更好比較。</p>
      <div class="row"><label class="button light file-button">拍一張<input type="file" accept="image/*" capture="environment" aria-label="拍植物照片"></label>
      <label class="button light file-button">從相簿選<input type="file" accept="image/*" multiple aria-label="從相簿選照片"></label></div>
      <div id="saved-photos" class="entry-gallery">${savedPreviews(item)}</div>
      <div id="draft-photos" class="entry-gallery">${uploadPreviews()}</div>
      </div></div>`;
}

function recordForm() {
  const item=currentRecord();
  const choices=(values,selected)=>options([['','選填'],...values.map(value=>[value,value])],selected??'');
  return `<section class="panel"><div class="section-title"><h2>${item?'改一改這天的紀錄':'記下新的發現'}</h2>
    ${item?'':'<p class="subtitle">每種植物一天一篇，可以放多張照片。也可以選以前的日期補記。</p>'}</div>
    <form id="record-form" class="fields">
      <label class="field">植物<select name="species">${options(plantChoices(true),plant)}</select></label>
      ${plant===newPlant?`<label class="field">植物名稱<input name="plantName" maxlength="40" required placeholder="例如：迷迭香"></label>`:''}
      <label class="field">觀察日期<input name="day" type="date" value="${day||today}" min="2020-01-01" max="${today}" required></label>
      ${recordPhoto(item)}
      <label class="field">高度（公分）<input type="number" name="height" min="0" max="300" step=".1" value="${esc(item?.height)}" placeholder="選填"></label>
      <label class="field">數得到的葉片<input type="number" name="leaves" min="0" max="999" value="${esc(item?.leaves)}" placeholder="選填"></label>
      <label class="field">今天長什麼樣子？<select name="condition">${choices(conditions,item?.condition)}</select></label>
      <label class="field">有澆水或換水嗎？<select name="water">${choices(waters,item?.water)}</select></label>
      <label class="field wide">我發現<textarea name="note" maxlength="500" rows="3" placeholder="例如頂端冒出兩片小葉子。">${esc(item?.note)}</textarea></label>
      <div class="wide">${errorBox}${submit('存到日記')}</div>
    </form></section>`;
}
const getDays=(type=plant)=>records.filter(item=>plantKey(item)===type&&shownPhotos(item).length);
function compared(item,selected,side) {
  const photos=shownPhotos(item);
  const active=photos.find(photo=>photo.id===selected)??photos[0];
  const caption=side==='first'?'第一天':'第二天';
  return `<figure class="photo-card">${photoTile(active,`${date(item.day)} 的${label(plantKey(item))}`,false)}
    <figcaption><small>${caption}</small><h3>${date(item.day)}</h3>
    ${photos.length>1?`<label class="field">這天要比哪張？<select id="compare-${side}-photo">
      ${options(photos.map((photo,i)=>[photo.id,`第 ${i+1} 張照片`]),active.id)}</select></label>`:''}
    ${details(item)?'<p>'+details(item)+'</p>':''}${item.note?'<p>'+esc(item.note)+'</p>':''}</figcaption></figure>`;
}
function compare() {
  const items=getDays();
  if (!items.some(item=>item.day===first) || !items.some(item=>item.day===second)) {
    first=items[1]?.day??'';
    second=items[0]?.day??'';
    firstPhoto=secondPhoto='';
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
  return `<section class="panel"><div class="section-title"><h2>比一比照片</h2>
    <p class="subtitle">選兩天的照片，找找看葉子或新芽有什麼變化。</p></div><div class="compare-controls">
    <label class="field">植物<select id="compare-plant">${options(plantChoices(),plant)}</select></label>
    ${ready?`<label class="field">第一天<select id="compare-first">${dayOptions(first,second)}</select></label>
      <label class="field">第二天<select id="compare-second">${dayOptions(second,first)}</select></label>`:''}</div>
    ${ready?`<div class="compare">${compared(a,firstPhoto,'first')}${compared(b,secondPhoto,'second')}</div>
      ${deltas.length?`<div class="delta"><strong>這兩天有什麼變化？</strong><p>${deltas.join(' · ')}</p></div>`:''}`:
      empty('有兩天的照片，就能比一比',items.length?'再替'+esc(label(plant))+'拍一天的照片。':esc(label(plant))+'還沒有照片。',
      teacher?'':button('記錄這種植物','tab',`data-screen="record" data-plant="${esc(plant)}"`,true))}</section>`;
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

function getMailbox(create=true) {
  if (mailboxCode) return mailboxCode;
  try { mailboxCode=localStorage.getItem(mailboxKey())||''; }
  catch {}
  if (!/^[0-9a-f]{32}$/.test(mailboxCode)) {
    mailboxCode='';
    if (!create) return '';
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
  const unread=!forTeacher&&letter.reply_unread;
  const state=unread?'新回覆':replied?'已回覆':forTeacher?'待回覆':'等老師回信';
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
  return `<details class="letter-card"${forTeacher?'':` id="letter-${esc(letter.id)}"${unread?` data-unread-version="${letter.reply_version}"`:''}`}${open?' open':''}><summary>
    <span class="letter-summary"><strong>${esc(letter.subject)}</strong>
      <span class="muted">${forTeacher?esc(letter.name)+' · ':''}${time(letter.created_at)}</span></span>
    <span class="letter-status${replied&&!unread?' replied':''}">${state}</span></summary>
    <div class="letter-content"><p class="letter-body">${esc(letter.message)}</p>${reply}</div></details>`;
}

function writeLetterView() {
  return `<div class="letter-layout">
    <section class="panel"><h2>寫信問老師</h2>
      <form id="letter-form" class="letter-form">
        <label class="field">信的標題<input name="subject" required maxlength="80" placeholder="例如：薄荷的葉子變黃了" autocomplete="off"></label>
        <label class="field">你想問老師什麼？<textarea name="message" required maxlength="800" rows="5"></textarea></label>
        ${errorBox}<div>${submit('寄給老師')}</div>
      </form>
    </section>
    <section class="panel" aria-labelledby="inbox-heading">
      <div class="letter-heading"><h2 id="inbox-heading">老師的回信</h2>${button('查看新回信','refresh-mailbox')}</div>
      <div id="student-inbox" class="letter-list"></div>
      <details class="mailbox-access"><summary>換裝置查看信件</summary>
        <p class="muted">換手機或電腦時，用同一個姓名登入，再填這組代碼，就能找到原本的信。</p>
        <label class="field">我的信箱代碼<input id="mailbox-code" readonly spellcheck="false"></label>
        <p id="mailbox-storage" class="error" hidden>這個瀏覽器記不住代碼，可以先抄下來。</p>
        <form id="mailbox-form" class="letter-form">
          <label class="field">輸入原本的信箱代碼<input name="code" autocomplete="off" spellcheck="false" maxlength="64" required></label>
          ${errorBox}<div>${submit('開啟原本的信箱')}</div>
        </form>
      </details>
    </section></div>`;
}

function showStudentLetters(list,letters,openId='') {
  list.innerHTML=letters.length ? letters.map(item=>letterCard(item,false,item.id===openId)).join('')
    : '<p class="muted">寄信後，回來這裡看老師的回信。</p>';
  if (openId&&list.isConnected) {
    const letter=document.getElementById('letter-'+openId);
    if (letter) {
      letter.querySelector('summary').focus();
      markReplyRead(letter);
    }
  }
}

async function loadMailbox(openId='') {
  const list=document.querySelector('#student-inbox');
  const code=getMailbox();
  const request=++mailboxRequest;
  list.setAttribute('aria-busy','true');
  try {
    const {letters}=await post('/letters/inbox',{code});
    if (code===mailboxCode&&request===mailboxRequest) showStudentLetters(list,letters,openId);
  } catch (failure) {
    if (code!==mailboxCode||request!==mailboxRequest) return;
    if (!list.hasChildNodes()) list.innerHTML=`<p class="error" role="alert">${esc(failure.message)}</p>`;
    else throw failure;
  } finally { if (request===mailboxRequest) list.setAttribute('aria-busy','false'); }
}

async function refreshReplyNotice() {
  const box=document.querySelector('#reply-notice');
  if (!box || document.hidden) return;
  const code=getMailbox(false);
  if (!code) return;
  const request=++replyNoticeRequest;
  try {
    const {unreadId}=await post('/letters/status',{code});
    if (request!==replyNoticeRequest || mailboxCode!==code || !box.isConnected || box.dataset.unread===(unreadId??'')) return;
    box.dataset.unread=unreadId??'';
    box.innerHTML=unreadId?button('老師有新回覆','open-reply',`data-id="${esc(unreadId)}"`,true):'';
  } catch {}
}

function studentView(openId='') {
  if (screen==='letters') {
    studentFrame(writeLetterView());
    showMailboxCode();
    return loadMailbox(openId);
  }
  studentFrame(screen==='record'?recordForm():screen==='compare'?compare():home());
  if (screen==='home') {
    refreshReplyNotice();
    refreshTimer ||= setInterval(refreshReplyNotice,20000);
  }
}
const short=id=>id.slice(0,5).toUpperCase();
function classRows() {
  const term=search.trim().toLowerCase();
  const result=students.filter(item=>(item.name.toLowerCase().includes(term)||short(item.id).toLowerCase().includes(term)) &&
    (!status || (status==='today'&&item.today) || (status==='empty'&&!item.count) || (status==='updated'&&item.has_update)));
  if (!result.length) return students.length
    ? status==='updated'&&!term?empty('目前沒有待看的更新',''):empty('沒有找到學生','試試其他姓名或篩選條件。')
    : empty('還沒有學生建立日記','');
  return `<div class="table-wrap"><table><thead><tr><th scope="col">學生</th><th scope="col">觀察紀錄</th><th scope="col">最近觀察</th><th scope="col">操作</th></tr></thead><tbody>
    ${result.map(item=>`<tr data-student="${esc(item.id)}"><td><strong>${esc(item.name)}</strong><span class="update-flag" role="img" aria-label="有新紀錄或修改" title="有新紀錄或修改"${item.has_update?'':' hidden'}>!</span><small>編號 ${short(item.id)}</small></td><td>${item.count} 筆 · ${item.plants} 種</td>
    <td>${item.today?'<strong>今天已記錄</strong>':date(item.last_day)}</td>
    <td>${button('查看','student',`data-id="${item.id}" aria-label="查看${esc(item.name)}的日記"`)}</td></tr>`).join('')}</tbody></table></div>`;
}
function metrics() {
  return [['已建立日記',students.length],['今天已記錄',students.filter(item=>item.today).length],
    ['累計觀察',students.reduce((total,item)=>total+item.count,0)]]
    .map(([name,value])=>`<div class="metric panel"><p>${name}</p><strong>${value}</strong></div>`).join('');
}
const photoCleanupMessage=()=>pendingPhotos ? `還有 ${pendingPhotos} 張舊照片正在移除，名單更新時會繼續處理。` : '';
function classView() {
  paint(title('','教師儀表板',date(today),
    button(teacherInboxLabel(),'teacher-letters','id="teacher-inbox-button"',true)+button('重新整理','refresh'))+
    `<section class="metrics" id="metrics" aria-label="班級概況">${metrics()}</section>
    <p id="photo-cleanup" class="muted" role="status">${photoCleanupMessage()}</p>
    <section class="panel"><h2 class="section-title">學生觀察進度</h2><div class="filters">
      <label class="field">搜尋姓名或編號<input id="search" type="search" placeholder="輸入姓名或編號" value="${esc(search)}"></label>
      <label class="field">看哪些紀錄？<select id="status">${options([['','全部學生'],['updated','有更新'],['today','今天已記錄'],['empty','還沒記錄']],status)}</select></label>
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
function measurement(value) {
  if (typeof value!=='number' && (typeof value!=='string' || !value.trim())) return null;
  const number=Number(value);
  return Number.isFinite(number)&&number>=0?number:null;
}
function growthChart(items,key,title,unit) {
  const values=items.map(item=>item[key]);
  const measured=values.filter(value=>value!==null);
  if (!measured.length) return `<figure class="growth-chart"><h3>${title}（${unit}）</h3>
    <p class="muted">這種植物還沒有填寫${title}。</p></figure>`;

  const max=measured.reduce((largest,value)=>Math.max(largest,value),0);
  const interval=Math.max(key==='leaves'?1:.1,max/4);
  const magnitude=10**Math.floor(Math.log10(interval));
  const step=Number((magnitude*[1,2,5,10].find(factor=>factor*magnitude>=interval)).toPrecision(4));
  const top=step*4;
  const start=items[0].time, end=items.at(-1).time, range=end-start;
  const x=time=>range?48+322*(time-start)/range:209;
  const y=value=>130-114*value/top;
  const ticks=range?[start,end]:[start];
  if (range>=4*86400000) ticks.splice(1,0,start+Math.floor(range/86400000/2)*86400000);
  const tickDate=time=>{
    const iso=new Date(time).toISOString().slice(0,10);
    return date(iso.slice(new Date(start).getUTCFullYear()===new Date(end).getUTCFullYear()?5:2));
  };
  const path=items.map(({time},i)=>values[i]===null?'':
    `${i===0||values[i-1]===null?'M':'L'} ${x(time)} ${y(values[i])}`).join(' ');
  const latest=items.findLast(item=>item[key]!==null);
  return `<figure class="growth-chart growth-${key}"><figcaption><h3>${title}（${unit}）</h3>
    <p class="muted">最新 ${latest[key]} ${unit} · ${date(latest.day)}</p></figcaption>
    <svg viewBox="0 0 398 162" role="img" aria-label="${title}趨勢圖，${measured.length} 筆測量">
      ${[0,1,2,3,4].map(index=>{
        const number=Number((index*step).toPrecision(5));
        return `<line x1="48" x2="370" y1="${y(number)}" y2="${y(number)}"></line>
          <text x="40" y="${y(number)+4}" text-anchor="end">${number}</text>`;
      }).join('')}
      ${ticks.map(time=>`<text x="${x(time)}" y="151" text-anchor="middle">${tickDate(time)}</text>`).join('')}
      <path d="${path}"></path>
      ${items.filter(item=>item[key]!==null).map(item=>`<circle cx="${x(item.time)}" cy="${y(item[key])}" r="4">
        <title>${date(item.day)} · ${item[key]} ${unit}</title></circle>`).join('')}
    </svg></figure>`;
}
function growthContent() {
  const items=records.filter(item=>plantKey(item)===growthPlant).map(item=>({...item,
    height:measurement(item.height),leaves:measurement(item.leaves),time:Date.parse(item.day+'T00:00:00Z')
  })).sort((a,b)=>a.time-b.time);
  return `<div class="growth-charts">${growthChart(items,'height','高度','公分')}${growthChart(items,'leaves','葉片數','片')}</div>
    <details class="growth-measurements"><summary>查看各日數值（${items.length} 筆）</summary>
      <div class="table-wrap"><table aria-label="各日觀察數值"><thead><tr>
        <th scope="col">日期</th><th scope="col">高度（公分）</th><th scope="col">葉片數（片）</th>
        <th scope="col">植物狀態</th><th scope="col">澆水或換水</th></tr></thead><tbody>
        ${items.map(item=>`<tr><th scope="row">${date(item.day)}</th><td>${item.height??'—'}</td><td>${item.leaves??'—'}</td>
          <td>${esc(item.condition||'—')}</td><td>${esc(item.water||'—')}</td></tr>`).join('')}
      </tbody></table></div></details>`;
}
function growthView() {
  const plants=[...new Set(records.map(plantKey))];
  if (!plants.includes(growthPlant)) growthPlant=plants[0]??'';
  return `<section class="panel growth-panel" aria-labelledby="growth-title">
    <div class="letter-heading"><h2 id="growth-title">生長統計</h2>
      ${plants.length?`<label class="field">植物<select id="growth-plant">${options(plants.map(key=>[key,label(key)]),growthPlant)}</select></label>`:''}
    </div>${plants.length?`<div id="growth-content">${growthContent()}</div>`:empty('還沒有觀察紀錄','')}</section>`;
}
function detailView() {
  paint(title('教師儀表板',esc(detail.name)+'的觀察日記','學生編號 '+short(detail.id)+' · '+records.length+' 筆紀錄',
    button('回學生名單','back')+button('更新紀錄','refresh-student')+button('刪除學生資料','delete-student'))+growthView()+compare()+
    `<section class="panel detail-list"><div class="letter-heading"><h2 id="observation-title" class="section-title" tabindex="-1">觀察紀錄</h2>
    ${button('新增觀察','teacher-new-record')}</div>${records.length?recordList(true):recordList(false)}</section>
    <dialog id="delete-student-dialog" aria-labelledby="delete-student-title" aria-describedby="delete-student-explanation">
      <form id="delete-student-form" class="gate-form" data-id="${esc(detail.id)}">
        <h2 id="delete-student-title">刪除學生資料</h2>
        <p id="delete-student-explanation">將刪除 <strong>${esc(detail.name)}</strong>（編號 ${short(detail.id)}）的日記帳號、觀察紀錄、照片，以及和老師的往來信件。網站上的資料刪除後無法復原。</p>
        <label class="field">請輸入學生姓名確認<input name="confirmName" type="text" required autocomplete="off"></label>
        ${errorBox}<div class="row">
          ${button('取消','cancel-student-delete')}
          <button type="submit" class="button danger">確認刪除</button>
        </div>
      </form>
    </dialog>
    ${canDeleteObservation?`<dialog id="delete-observation-dialog" aria-labelledby="delete-observation-title" aria-describedby="delete-observation-explanation">
      <form id="delete-observation-form" class="gate-form">
        <h2 id="delete-observation-title">刪除觀察紀錄</h2>
        <p id="delete-observation-explanation"></p>
        ${errorBox}<div class="row">${button('取消','cancel-delete','autofocus')}
          <button type="submit" class="button danger">確認刪除</button></div>
      </form>
    </dialog>`:''}`);
}
function teacherRecordView() {
  paint(title('教師儀表板',esc(detail.name)+'的觀察日記','',button('回這位學生的日記','refresh-student'))+recordForm());
}
async function loadRecords() { records=(await api('/observations')).observations; }
async function loadClass() {
  const request=++classRequest;
  const result=await api('/classroom');
  if (request!==classRequest) return;
  today=result.today;
  students=result.students;
  pendingLetters=result.pendingLetters||0;
  pendingPhotos=result.pendingPhotos||0;
}
async function loadStudent(id,reset) {
  const data=await api('/classroom/'+encodeURIComponent(id));
  detail=data.student;
  records=data.observations;
  canDeleteObservation=data.canDeleteObservation===true;
  if (reset) {
    growthPlant='';
    plant=plantChoices().find(([key])=>getDays(key).length>=2)?.[0]||(records[0]?plantKey(records[0]):'mugwort');
    first=second=firstPhoto=secondPhoto='';
  }
  detailView();
  if (detail.revision) {
    await post('/classroom/'+encodeURIComponent(id)+'/seen',{revision:detail.revision})
      .catch(()=>toast('還沒能更新查看狀態，請等一下再試。'));
  }
}
function pollClass() {
  if (refreshTimer) return;
  refreshTimer=setInterval(async()=>{
    if (document.hidden||detail||!document.querySelector('#class-rows')) return;
    try {
      await loadClass();
      const list=document.querySelector('#class-rows');
      if (list) {
        if (list.contains(document.activeElement)) {
          const updates=new Set(students.filter(item=>item.has_update).map(item=>item.id));
          for (const row of list.querySelectorAll('tr[data-student]')) {
            row.querySelector('.update-flag').hidden=!updates.has(row.dataset.student);
          }
        } else list.innerHTML=classRows();
        document.querySelector('#metrics').innerHTML=metrics();
        document.querySelector('#teacher-inbox-button').textContent=teacherInboxLabel();
        document.querySelector('#photo-cleanup').textContent=photoCleanupMessage();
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
    catch { throw new Error('這張照片打不開。可以重拍，或從相簿選一張 JPG 或 PNG。'); }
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
function encodePhoto(blob) {
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result.split(',')[1]);
    reader.onerror=()=>reject(new Error('有一張照片無法讀取，請重新選擇。'));
    reader.readAsDataURL(blob);
  });
}

async function toggleStudentPhoto(control) {
  const form=control.form;
  const submitButton=form.querySelector('button[type=submit]');
  if (submitButton.disabled) return;
  const {id,version,withdrawn}=control.dataset;
  const hide=withdrawn==='0';
  if (hide&&!confirm('要撤回這張照片嗎？文字紀錄會留著，你也可以補拍或恢復照片。')) return;
  submitButton.disabled=true;
  try {
    const changed=await post('/observations/'+encodeURIComponent(id)+'/photo',{version:Number(version),withdrawn:hide});
    recentPhotos.delete(id);
    const item=currentRecord();
    const photo=photoEntries(item).find(photo=>photo.id===id);
    if (photo&&photo.photo_version<=changed.photo_version) Object.assign(photo,changed);
    if (control.isConnected&&photo) {
      const saved=form.querySelector('#saved-photos');
      saved.innerHTML=savedPreviews(item);
      for (const image of saved.querySelectorAll('img[data-journal-photo]')) photoObserver.observe(image);
      Array.from(saved.querySelectorAll('[data-action=toggle-photo]')).find(button=>button.dataset.id===id)?.focus({preventScroll:true});
    }
    toast(hide?'照片已撤回。':'原照片放回日記了。');
  } finally { submitButton.disabled=false; }
}

async function markReplyRead(letter) {
  const version=letter.dataset.unreadVersion;
  if (!letter.open || !letter.isConnected || !version) return;
  delete letter.dataset.unreadVersion;
  try {
    const {seen}=await post('/letters/seen',{id:letter.id.slice('letter-'.length),code:getMailbox(),version:Number(version)});
    if (seen) {
      const badge=letter.querySelector('.letter-status');
      badge.textContent='已回覆';
      badge.classList.add('replied');
      return;
    }
  } catch {}
  letter.dataset.unreadVersion=version;
}
document.addEventListener('toggle',event=>markReplyRead(event.target),true);

document.addEventListener('cancel',event=>{
  if (['delete-student-dialog','delete-observation-dialog'].includes(event.target.id) &&
      event.target.querySelector('button[type=submit]').disabled) {
    event.preventDefault();
  }
},true);

document.addEventListener('submit',async event=>{
  const form=event.target;
  const replyId=form.dataset.replyId;
  if (!replyId&&!['student-form','legacy-form','teacher-form','record-form','letter-form','mailbox-form',
    'delete-student-form','delete-observation-form'].includes(form.id)) return;
  event.preventDefault();
  const send=event.submitter||form.querySelector('button[type=submit]');
  if (send.disabled || form.getAttribute('aria-busy')==='true') return;
  const error=form.querySelector('.error');
  const data=new FormData(form);
  const controls=form.querySelectorAll('button');
  const pairedForm={'letter-form':'mailbox-form','mailbox-form':'letter-form','student-form':'legacy-form','legacy-form':'student-form'}[form.id];
  const pairedControls=pairedForm ? main.querySelectorAll(`#${pairedForm} button[type=submit]`) : [];
  form.setAttribute('aria-busy','true');
  controls.forEach(control=>control.disabled=true);
  pairedControls.forEach(control=>control.disabled=true);
  error.textContent='';
  try {
    if (form.id==='student-form'||form.id==='legacy-form') {
      const entry=data.get('entry');
      const endpoint=send.value==='start'?'/student/start':'/student/login';
      const credentials=form.id==='legacy-form'?{code:entry}:{name:entry};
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
    } else if (form.id==='delete-student-form') {
      const id=form.dataset.id;
      const result=await post('/classroom/'+encodeURIComponent(id)+'/delete',{name:data.get('confirmName')});
      students=students.filter(student=>student.id!==id);
      pendingPhotos+=result.photosQueued;
      detail=null;
      records=[];
      form.closest('dialog').close();
      classView();
      toast('已刪除這位學生的資料。');
      const list=document.querySelector('#class-rows');
      await loadClass().then(()=>{ if (list.isConnected) classView(); }).catch(()=>{});
    } else if (form.id==='delete-observation-form') {
      const record=records.find(item=>item.id===form.dataset.id);
      if (!record) throw new Error('找不到這筆觀察紀錄，請更新紀錄再試。');
      const path='/classroom/'+encodeURIComponent(detail.id)+'/observations/delete';
      const result=await post(path,{id:record.id,revision:detail.revision});
      for (const photo of photoEntries(record)) recentPhotos.delete(photo.id);
      detail=result.student;
      records=result.observations;
      form.closest('dialog').close();
      detailView();
      document.querySelector('#observation-title').focus({preventScroll:true});
      toast('已刪除這筆觀察紀錄。');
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
      toast('信已經寄給老師了。');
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
      toast('找到原本的信箱了。');
    } else if (replyId) {
      await post('/teacher/letters/'+encodeURIComponent(replyId),{reply:data.get('reply')});
      const badge=form.closest('.letter-card').querySelector('.letter-status');
      badge.textContent='已回覆';
      badge.classList.add('replied');
      send.textContent='更新回覆';
      toast('回信已送出，學生可以在日記裡看到。');
    } else {
      await uploadJob;
      if (!form.isConnected) return;
      if (customPlant(plant)) {
        data.set('species','other');
        data.set('plantName',label(plant));
      }
      const photos=await Promise.all(uploads.map(async image=>({token:image.token,image:await encodePhoto(image.blob)})));
      const studentId=teacher ? detail.id : null;
      const path=studentId ? '/classroom/'+encodeURIComponent(studentId)+'/observations' : '/observations';
      await post(path,{...Object.fromEntries(data),photos});
      clearUpload();
      screen='home';
      if (studentId) await loadStudent(studentId,false);
      else {
        await loadRecords();
        studentView();
      }
      toast('這天的觀察存好了。');
    }
  } catch (failure) {
    error.textContent=failure.message;
    if (form.id==='student-form' && failure.status===409 && send.value!=='start') {
      const legacy=document.querySelector('#legacy-access');
      legacy.hidden=false;
      legacy.open=true;
      legacy.querySelector('input').focus();
    }
  } finally {
    form.setAttribute('aria-busy','false');
    controls.forEach(control=>control.disabled=false);
    pairedControls.forEach(control=>control.disabled=false);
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
    const form=input.form;
    const files=Array.from(input.files);
    input.value='';
    if (!files.length) return;
    const error=form.querySelector('.error');
    const previous=uploadJob;
    const job=(async()=>{
      await previous;
      if (!form.isConnected) return;
      if (uploads.length+files.length>maxPhotosPerSave) {
        error.textContent='一次最多選 6 張。存好後，還可以回到這篇日記繼續新增。';
        return;
      }
      error.textContent='';
      let failed=0;
      for (const file of files) {
        if (!form.isConnected) return;
        try {
          const blob=await compress(file);
          if (!form.isConnected) return;
          uploads.push({blob,url:URL.createObjectURL(blob),token:crypto.randomUUID()});
        } catch { failed++; }
      }
      form.querySelector('#draft-photos').innerHTML=uploadPreviews();
      if (failed) error.textContent=`有 ${failed} 張照片打不開，可以重拍或改選 JPG、PNG。`;
    })();
    uploadJob=job;
    await job;
    if (job===uploadJob) uploadJob=null;
  } else if (input.form?.id==='record-form'&&['species','day'].includes(input.name)) {
    if (!input.value||!input.validity.valid) return;
    const form=input.form;
    const existing=currentRecord();
    const previousPlant=plant;
    const data=new FormData(form);
    plant=data.get('species');
    day=data.get('day');
    const target=currentRecord();
    if (existing||target||previousPlant!==plant) {
      clearUpload();
      if (teacher) teacherRecordView(); else studentView();
      const next=document.querySelector(`#record-form [name="${input.name}"]`);
      (plant===newPlant&&input.name==='species'?document.querySelector('[name=plantName]'):next)?.focus();
    }
  } else if (input.id==='growth-plant') {
    growthPlant=input.value;
    document.querySelector('#growth-content').innerHTML=growthContent();
  } else if (input.id.startsWith('compare-')) {
    if (input.id==='compare-plant') { plant=input.value; first=second=firstPhoto=secondPhoto=''; }
    if (input.id==='compare-first') { first=input.value; firstPhoto=''; }
    if (input.id==='compare-second') { second=input.value; secondPhoto=''; }
    if (input.id==='compare-first-photo') firstPhoto=input.value;
    if (input.id==='compare-second-photo') secondPhoto=input.value;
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
    if (action==='delete-student') {
      document.querySelector('#delete-student-dialog').showModal();
      document.querySelector('#delete-student-form input').focus();
    } else if (action==='delete-observation') {
      const record=records.find(item=>item.id===id);
      if (!record) return;
      const dialog=document.querySelector('#delete-observation-dialog');
      dialog.querySelector('form').dataset.id=id;
      dialog.querySelector('.error').textContent='';
      dialog.querySelector('#delete-observation-explanation').textContent=
        `將刪除${detail.name}在 ${date(record.day)} 的「${label(plantKey(record))}」觀察紀錄與照片。刪除後無法在網站上復原。`;
      dialog.showModal();
    } else if (action==='cancel-student-delete'||action==='cancel-delete') {
      actionButton.closest('dialog').close();
    } else if (action==='retry-photo') {
      const image=actionButton.closest('.journal-photo').querySelector('img');
      await loadPhoto(image,photoRequests.signal);
    } else if (action==='logout') {
      updateToken('');
      location.reload();
    }
    else if (action==='edit'||action==='tab'||action==='teacher-new-record') {
      clearUpload();
      screen=action==='tab'?target:'record';
      plant=key||plant;
      if (screen==='compare'&&!key&&getDays().length<2) {
        plant=plantChoices().find(([type])=>getDays(type).length>=2)?.[0]??(plant===newPlant?'mugwort':plant);
      }
      day=edit||'';
      first=second=firstPhoto=secondPhoto='';
      if (teacher) teacherRecordView(); else await studentView();
    } else if (action==='unpick-photo') {
      if (actionButton.form.getAttribute('aria-busy')==='true') return;
      const selected=uploads.find(image=>image.token===id);
      if (!selected) return;
      URL.revokeObjectURL(selected.url);
      uploads=uploads.filter(image=>image.token!==id);
      document.querySelector('#draft-photos').innerHTML=uploadPreviews();
    } else if (action==='toggle-photo') {
      await toggleStudentPhoto(actionButton);
    } else if (action==='open-reply') {
      screen='letters';
      await studentView(id);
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
  if (!user && sessionToken) updateToken('');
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
  paint(`<section class="panel gate"><h1>日記暫時打不開</h1><p class="subtitle">${esc(error.message)}</p><p><a href="${teacher ? teacherPage : studentPage}">再試一次</a></p></section>`);
}
