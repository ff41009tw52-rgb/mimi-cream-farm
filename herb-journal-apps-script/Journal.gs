var JOURNAL_STORE = 'HERB_JOURNAL_FILE';
var JOURNAL_PIN = 'HERB_JOURNAL_TEACHER_PIN';
var JOURNAL_SECRET = 'HERB_JOURNAL_SESSION_SECRET';
var JOURNAL_ATTEMPTS = 'HERB_JOURNAL_TEACHER_ATTEMPTS';
var JOURNAL_CACHE = 'herb-journal-metadata-v1';
var JOURNAL_UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
var JOURNAL_PLANTS = {mugwort:'艾草', mint:'薄荷', marigold:'芳香萬壽菊'};

function doPost(event) {
  var raw = event && event.postData ? event.postData.contents : '';
  if (!raw || raw.length > 9700000) return response_({status:413,data:{error:'上傳的照片太大。'}});
  var envelope;
  try { envelope = JSON.parse(raw); }
  catch (error) { return response_({status:400,data:{error:'請重新送出資料。'}}); }
  if (!envelope || envelope.channel !== 'herb-journal') return photoBridgePost_(event);
  try {
    return response_({status:200,data:journalRequest_(envelope)});
  } catch (error) {
    if (!error.journalStatus) console.error('Journal request failed', String(envelope.path || '').split('/')[2], error.name);
    return response_({status:error.journalStatus || 503,data:{
      error:error.journalStatus ? error.message : '日記暫時連不上，請稍後再試。'
    }});
  }
}

function journalError_(message, status) {
  var error = new Error(message);
  error.journalStatus = status || 400;
  throw error;
}

function journalLock_(callback) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(12000)) journalError_('有其他日記正在儲存，請稍等一下再試。',503);
  try { return callback(); }
  finally { lock.releaseLock(); }
}

function journalToday_() { return Utilities.formatDate(new Date(),'Asia/Taipei','yyyy-MM-dd'); }

function journalHash_(value) {
  return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,value,Utilities.Charset.UTF_8));
}

function journalFileId_() {
  var id = PropertiesService.getScriptProperties().getProperty(JOURNAL_STORE);
  if (!id) journalError_('日記資料正在設定中，請稍後再試。',503);
  return id;
}

function journalData_() {
  var id = journalFileId_();
  var cached = CacheService.getScriptCache().get(JOURNAL_CACHE);
  if (cached) return JSON.parse(cached);
  var result = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?alt=media',{
    headers:{Authorization:'Bearer ' + ScriptApp.getOAuthToken()}
  });
  return JSON.parse(result.getContentText('UTF-8'));
}

function journalWrite_(db) {
  var content = JSON.stringify(db);
  var cache = CacheService.getScriptCache();
  cache.remove(JOURNAL_CACHE);
  var blob = Utilities.newBlob(content,'application/json','herb-journal.json');
  Drive.Files.update({},journalFileId_(),blob,{fields:'id'});
  if (blob.getBytes().length < 98000) {
    try { cache.put(JOURNAL_CACHE,content,21600); }
    catch (error) { console.error('Journal cache write failed',error.name); }
  }
}

function installJournal_(pin, seed) {
  return journalLock_(function () {
    if (!/^\d{4}$/.test(String(pin))) throw new Error('請設定四位數教師密碼。');
    var properties = PropertiesService.getScriptProperties();
    if (!properties.getProperty(JOURNAL_SECRET)) {
      properties.setProperty(JOURNAL_SECRET,Utilities.getUuid()+Utilities.getUuid()+Utilities.getUuid());
    }
    properties.setProperty(JOURNAL_PIN,String(pin));
    if (properties.getProperty(JOURNAL_STORE)) return;
    var db = seed || {students:[],observations:[],letters:[],pendingTrash:[]};
    var blob = Utilities.newBlob(JSON.stringify(db),'application/json','herb-journal.json');
    var file = Drive.Files.create({
      name:'香草扦插觀察日記－日記資料.json', mimeType:'application/json', parents:[folderId_()]
    },blob,{fields:'id'});
    properties.setProperty(JOURNAL_STORE,file.id);
  });
}

function journalName_(value) {
  var name = typeof value === 'string' ? value.trim().replace(/\s+/gu,' ') : '';
  if (!name || Array.from(name).length > 24 || /[\p{Cc}\p{Cf}]/u.test(name)) journalError_('請輸入 1 到 24 個字的姓名。');
  return name;
}
function journalNameKey_(name) { return name.replace(/ /g,'').replace(/[A-Z]/g,function (letter) { return letter.toLowerCase(); }); }

function journalEqual_(left,right) {
  if (left.length !== right.length) return false;
  var difference = 0;
  for (var i = 0; i < left.length; i++) difference |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return difference === 0;
}

function journalSign_(payload) {
  var properties = PropertiesService.getScriptProperties();
  var key = properties.getProperty(JOURNAL_SECRET);
  if (!key) journalError_('日記登入正在設定中。',503);
  var binding = payload.startsWith('teacher.') ? properties.getProperty(JOURNAL_PIN) : '';
  return hex_(Utilities.computeHmacSha256Signature('herb-drive:' + binding + ':' + payload,key));
}

function journalLogin_(student, code) {
  var role = student ? 'student' : 'teacher';
  var expires = Math.floor(Date.now() / 1000) + (student ? 180 : 7) * 86400;
  var payload = [role,student ? student.id : '-',expires].join('.');
  var result = {role:role,sessionToken:payload + '.' + journalSign_(payload)};
  if (student) { result.id = student.id; result.name = student.name; }
  if (code) result.code = code;
  return result;
}

function journalSession_(db,token) {
  if (typeof token !== 'string' || token.length > 145) return null;
  var parts = token.split('.');
  if (parts.length !== 4 || !/^\d{10}$/.test(parts[2]) || Number(parts[2]) <= Date.now() / 1000 ||
      (parts[0] !== 'teacher' && parts[0] !== 'student') ||
      !journalEqual_(parts[3],journalSign_(parts.slice(0,3).join('.')))) return null;
  if (parts[0] === 'teacher') return {role:'teacher'};
  var student = db.students.find(function (item) { return item.id === parts[1]; });
  return student ? {role:'student',id:student.id,name:student.name} : null;
}

function journalTeacherLogin_(input) {
  var pin = PropertiesService.getScriptProperties().getProperty(JOURNAL_PIN);
  var code = typeof input.code === 'string' ? input.code.trim() : '';
  if (!pin) journalError_('教師登入正在設定中，請稍後再試。',503);
  if (!/^\d{4}$/.test(code)) journalError_('請輸入四位數教師登入密碼。');
  return journalLock_(function () {
    var properties = PropertiesService.getScriptProperties();
    var now = Date.now();
    var state = JSON.parse(properties.getProperty(JOURNAL_ATTEMPTS) || '{"since":0,"count":0}');
    if (now - state.since >= 900000) state = {since:now,count:0};
    if (state.count >= 6) journalError_('嘗試次數太多，請稍後再試。',429);
    if (!journalEqual_(journalHash_(code),journalHash_(pin))) {
      state.count++;
      properties.setProperty(JOURNAL_ATTEMPTS,JSON.stringify(state));
      journalError_('教師登入密碼有誤。',401);
    }
    if (state.count) properties.deleteProperty(JOURNAL_ATTEMPTS);
    return journalLogin_(null);
  });
}

function journalStudentAccess_(db,path,input) {
  if (path === '/api/student/start') {
    var newName = journalName_(input.name);
    if (db.students.some(function (student) { return journalNameKey_(student.name) === journalNameKey_(newName); })) {
      journalError_('這個姓名已有日記，請選「登入日記」。',409);
    }
    var raw = Utilities.getUuid().replace(/-/g,'').slice(0,20).toUpperCase();
    var student = {id:Utilities.getUuid(), name:newName, code_hash:journalHash_(raw), created_at:new Date().toISOString(),
      revision:0, seen_revision:0};
    db.students.push(student);
    journalWrite_(db);
    return journalLogin_(student,raw.match(/.{4}/g).join('-'));
  }
  if (Object.hasOwn(input,'name')) {
    var name = journalName_(input.name);
    var matching = db.students.filter(function (student) { return journalNameKey_(student.name) === journalNameKey_(name); });
    if (matching.length === 0) journalError_('找不到這個姓名的日記。第一次使用可以選「建立新日記」。',404);
    if (matching.length > 1) journalError_('有兩份以上同名的舊日記，請用原有的紀錄碼登入。',409);
    return journalLogin_(matching[0]);
  }
  var code = typeof input.code === 'string' ? input.code.replace(/[\s-]/g,'').toUpperCase() : '';
  if (!/^[A-F0-9]{20}$/.test(code)) journalError_('請輸入完整的個人紀錄碼。',401);
  var hash = journalHash_(code);
  var existing = db.students.find(function (student) { return journalEqual_(student.code_hash,hash); });
  if (!existing) journalError_('找不到這組紀錄碼。',401);
  return journalLogin_(existing);
}

function journalMeasure_(raw,max,whole) {
  if (raw == null || raw === '') return null;
  var number = Number(raw);
  if (typeof raw !== 'string' || !Number.isFinite(number) || number < 0 || number > max || (whole && !Number.isInteger(number))) {
    journalError_('請確認高度與葉片數。');
  }
  return number;
}

function journalPlant_(input) {
  if (Object.hasOwn(JOURNAL_PLANTS,input.species)) return {species:input.species,plant_name:''};
  if (input.species !== 'other') journalError_('請選擇植物。');
  var name = typeof input.plantName === 'string' ? input.plantName.normalize('NFKC').trim().replace(/\s+/g,' ') : '';
  if (!name || Array.from(name).length > 40 || /[\p{Cc}\p{Cf}]/u.test(name)) journalError_('請填寫 1 到 40 個字的植物名稱。');
  var known = Object.keys(JOURNAL_PLANTS).find(function (key) { return JOURNAL_PLANTS[key] === name; });
  return known ? {species:known,plant_name:''} : {species:'other',plant_name:name};
}

function journalPhotoFiles_(input,lookup) {
  var photos = input.photos || [];
  if (!Array.isArray(photos) || photos.length > 6) journalError_('一次最多選 6 張照片。');
  var tokens = new Set();
  return photos.map(function (photo) {
    if (!photo || typeof photo.token !== 'string' || !JOURNAL_UUID.test(photo.token) || tokens.has(photo.token) ||
        typeof photo.image !== 'string' || photo.image.length > 1600000) journalError_('請重新選擇照片。');
    tokens.add(photo.token);
    var digest = journalHash_(JSON.stringify(lookup.concat(photo.token)));
    var id = [digest.slice(0,8),digest.slice(8,12),digest.slice(12,16),digest.slice(16,20),digest.slice(20,32)].join('-');
    var bytes = Utilities.base64Decode(photo.image);
    if (bytes.length < 4 || bytes.length > PHOTO_BYTES_MAX || hex_(bytes.slice(0,3)) !== 'ffd8ff' ||
        hex_(bytes.slice(-2)) !== 'ffd9') journalError_('這張照片無法讀取。');
    return {id:id,bytes:bytes};
  });
}

function journalPutPhoto_(id,bytes) {
  var parent = folderId_();
  var name = id + '.jpg';
  var query = "'" + parent + "' in parents and name = '" + name + "' and trashed = false";
  var previous = Drive.Files.list({q:query,fields:'files(id)',pageSize:1}).files || [];
  if (previous.length) return previous[0].id;
  var blob = Utilities.newBlob(bytes,'image/jpeg',name);
  return Drive.Files.create({name:name,parents:[parent],mimeType:'image/jpeg'},blob,{fields:'id'}).id;
}

function journalSave_(db,student,input) {
  var plant = journalPlant_(input);
  var day = input.day;
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) || day < '2020-01-01' || day > journalToday_()) {
    journalError_('請選擇今天或以前的日期。');
  }
  var parsed = new Date(day + 'T00:00:00Z');
  if (!Number.isFinite(+parsed) || parsed.toISOString().slice(0,10) !== day) journalError_('請確認日期。');
  var note = input.note == null ? '' : input.note;
  var condition = input.condition || null;
  var water = input.water || null;
  if (typeof note !== 'string' || note.length > 500 ||
      (condition && !['挺立','冒新芽','有點萎垂','部分葉片變黃','其他'].includes(condition)) ||
      (water && !['有澆水','有換水','沒有澆水或換水'].includes(water))) journalError_('請確認觀察欄位，文字限 500 字。');
  var fields = {height:journalMeasure_(input.height,300,false),leaves:journalMeasure_(input.leaves,999,true),
    condition:condition,water:water,note:note.trim()};
  var lookup = [student.id,plant.species,plant.plant_name,day];
  var images = journalPhotoFiles_(input,lookup);
  var record = db.observations.find(function (item) {
    return item.student_id === student.id && item.species === plant.species && item.plant_name === plant.plant_name && item.day === day;
  });
  var changed = false;
  if (!record) {
    if (!images.length) journalError_('請先拍照或選擇一張植物照片。');
    record = {id:Utilities.getUuid(),student_id:student.id,species:plant.species,plant_name:plant.plant_name,day:day,photos:[]};
    db.observations.push(record);
    changed = true;
  }
  for (var key of Object.keys(fields)) {
    if (record[key] !== fields[key]) { record[key] = fields[key]; changed = true; }
  }
  for (var image of images) {
    if (record.photos.some(function (photo) { return photo.id === image.id; })) continue;
    var driveId = journalPutPhoto_(image.id,image.bytes);
    // A new upload can reuse a file that is still waiting to be moved to the trash.
    if (db.pendingTrash.includes(driveId)) {
      db.pendingTrash = db.pendingTrash.filter(function (id) { return id !== driveId; });
    }
    record.photos.push({id:image.id,drive_id:driveId,photo_withdrawn:0,photo_version:0});
    changed = true;
  }
  if (changed) {
    student.revision++;
    journalWrite_(db);
  }
  return {ok:true};
}

function journalObservations_(db,id) {
  return db.observations.filter(function (item) { return item.student_id === id; }).sort(function (a,b) {
    return b.day.localeCompare(a.day) || a.species.localeCompare(b.species) || a.plant_name.localeCompare(b.plant_name);
  });
}
function journalPublicPhoto_(photo) { return {id:photo.id,photo_withdrawn:photo.photo_withdrawn,photo_version:photo.photo_version}; }
function journalPublicObservations_(db,id) {
  return journalObservations_(db,id).map(function (record) {
    var result = {...record,photos:record.photos.map(journalPublicPhoto_)};
    delete result.student_id;
    return result;
  });
}

function journalFindPhoto_(db,user,id) {
  for (var record of db.observations) {
    if (user.role !== 'teacher' && user.id !== record.student_id) continue;
    var photo = record.photos.find(function (image) { return image.id === id; });
    if (photo) return {record:record,photo:photo};
  }
  journalError_('找不到這張照片。',404);
}

function journalSetPhoto_(db,user,id,input) {
  if (!Number.isSafeInteger(input.version) || input.version < 0 || typeof input.withdrawn !== 'boolean') {
    journalError_('請重新開啟這筆紀錄再試一次。');
  }
  var found = journalFindPhoto_(db,user,id);
  var photo = found.photo;
  var withdrawn = Number(input.withdrawn);
  if (photo.photo_version !== input.version) {
    if (photo.photo_version === input.version + 1 && photo.photo_withdrawn === withdrawn) return journalPublicPhoto_(photo);
    journalError_('這張照片剛有更新。請重新開啟這筆紀錄再試一次。',409);
  }
  if (photo.photo_withdrawn !== withdrawn) {
    photo.photo_withdrawn = withdrawn;
    photo.photo_version++;
    db.students.find(function (student) { return student.id === found.record.student_id; }).revision++;
    journalWrite_(db);
  }
  return journalPublicPhoto_(photo);
}

function journalText_(value,label,max) {
  var text = typeof value === 'string' ? value.trim() : '';
  if (!text || text.length > max) journalError_('請填寫' + label + '，最多 ' + max + ' 字。');
  return text;
}
function journalLetterView_(letter) {
  var result = {...letter};
  delete result.student_id;
  delete result.mailbox_hash;
  return result;
}
function journalLetterOrder_(a,b) { return b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id); }
function journalMailbox_(db,student,path,input) {
  var code = typeof input.code === 'string' ? input.code.replace(/[\s-]/g,'').toLowerCase() : '';
  if (!/^[a-f0-9]{32}$/.test(code)) journalError_('請輸入完整的信箱代碼。');
  var hash = journalHash_(code);
  var letters = db.letters.filter(function (letter) { return letter.student_id === student.id && letter.mailbox_hash === hash; });
  if (path === '/api/letters/inbox') return {letters:letters.sort(journalLetterOrder_).map(journalLetterView_)};
  if (path === '/api/letters/status') {
    var unread = letters.filter(function (letter) { return Boolean(letter.reply_unread); }).sort(function (a,b) {
      return b.replied_at.localeCompare(a.replied_at) || a.id.localeCompare(b.id);
    });
    return {unreadId:unread.length ? unread[0].id : null};
  }
  if (typeof input.id !== 'string' || !JOURNAL_UUID.test(input.id)) journalError_('請重新打開這封信。');
  var own = letters.find(function (letter) { return letter.id === input.id; });
  if (path === '/api/letters/seen') {
    if (!Number.isSafeInteger(input.version) || input.version < 1) journalError_('請重新打開這封信。');
    if (!own || own.reply_version !== input.version) return {seen:false};
    if (own.reply_unread) { own.reply_unread = 0; journalWrite_(db); }
    return {seen:true};
  }
  var subject = journalText_(input.subject,'主旨',80);
  var message = journalText_(input.message,'想問老師的問題',800);
  if (own && own.subject === subject && own.message === message) return {letter:journalLetterView_(own)};
  if (db.letters.some(function (letter) { return letter.id === input.id; })) journalError_('這封信已送過，請重新開啟信箱確認。',409);
  var letter = {id:input.id,student_id:student.id,mailbox_hash:hash,subject:subject,message:message,
    created_at:new Date().toISOString(),reply:null,replied_at:null,reply_unread:0,reply_version:0};
  db.letters.push(letter);
  journalWrite_(db);
  return {letter:journalLetterView_(letter)};
}

function journalReply_(db,id,input) {
  var reply = journalText_(input.reply,'回覆',1000);
  var letter = db.letters.find(function (item) { return item.id === id; });
  if (!letter) journalError_('找不到這封信。',404);
  if (letter.reply !== reply) {
    letter.reply = reply;
    letter.replied_at = new Date().toISOString();
    letter.reply_version++;
    letter.reply_unread = 1;
    journalWrite_(db);
  }
  return {reply:letter.reply,replied_at:letter.replied_at};
}

function journalDrainTrash_(db) {
  var remaining = [];
  db.pendingTrash.forEach(function (id,index) {
    if (index >= 6) { remaining.push(id); return; }
    try {
      Drive.Files.update({trashed:true},id,null,{fields:'id'});
    } catch (error) { remaining.push(id); }
  });
  if (db.pendingTrash.length !== remaining.length) {
    db.pendingTrash = remaining;
    journalWrite_(db);
  }
}

function journalQueuePhotos_(db,records) {
  var photos = records.flatMap(function (record) {
    return record.photos.map(function (photo) { return photo.drive_id; });
  }).filter(Boolean);
  db.pendingTrash = Array.from(new Set(db.pendingTrash.concat(photos)));
  return photos.length;
}

function journalDeleteStudent_(db,student,input) {
  if (typeof input.name !== 'string' || input.name.trim() !== student.name) journalError_('姓名要和日記上的名字相同。請確認後再試。');
  var photosQueued = journalQueuePhotos_(db,journalObservations_(db,student.id));
  db.students = db.students.filter(function (item) { return item.id !== student.id; });
  db.observations = db.observations.filter(function (item) { return item.student_id !== student.id; });
  db.letters = db.letters.filter(function (item) { return item.student_id !== student.id; });
  journalWrite_(db);
  try { journalDrainTrash_(db); }
  catch (error) { console.error('Journal photo cleanup will retry',error.name); }
  return {ok:true,photosQueued:photosQueued};
}

function journalStudentDetail_(db,student) {
  return {student:{id:student.id,name:student.name,revision:student.revision},
    observations:journalPublicObservations_(db,student.id),canDeleteObservation:true};
}

function journalDeleteObservation_(db,student,input) {
  if (typeof input.id !== 'string' || !JOURNAL_UUID.test(input.id)) journalError_('請重新開啟這筆觀察紀錄。');
  var index = db.observations.findIndex(function (item) { return item.id === input.id; });
  if (index === -1) return journalStudentDetail_(db,student);
  var record = db.observations[index];
  if (record.student_id !== student.id) journalError_('找不到這筆觀察紀錄。',404);
  if (!Number.isSafeInteger(input.revision) || input.revision !== student.revision) {
    journalError_('觀察紀錄剛有更新。請點「更新紀錄」，確認內容後再刪除。',409);
  }
  journalQueuePhotos_(db,[record]);
  db.observations.splice(index,1);
  if (student.seen_revision === student.revision) student.seen_revision++;
  student.revision++;
  journalWrite_(db);
  // The classroom's existing cleanup also retries files that cannot be trashed yet.
  try { journalDrainTrash_(db); }
  catch (error) { console.error('Journal photo cleanup will retry',error.name); }
  return journalStudentDetail_(db,student);
}

function journalClass_(db) {
  var today = journalToday_();
  var students = db.students.slice().sort(function (a,b) {
    return b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id);
  }).map(function (student) {
    var records = journalObservations_(db,student.id);
    return {id:student.id,name:student.name,count:records.length,plants:new Set(records.map(function (record) {
      return record.species + ':' + record.plant_name;
    })).size,last_day:records.length ? records[0].day : null,
      today:Number(records.some(function (record) { return record.day === today; })),
      has_update:Number(student.revision > student.seen_revision)};
  });
  return {today:today,students:students,pendingLetters:db.letters.filter(function (letter) { return !letter.replied_at; }).length,
    pendingPhotos:db.pendingTrash.length};
}

function journalRequest_(envelope) {
  var path = envelope.path;
  var method = envelope.method;
  var input = envelope.data || {};
  if (typeof path !== 'string' || !path.startsWith('/api/') || path.length > 100 || !['GET','POST'].includes(method) ||
      typeof input !== 'object' || Array.isArray(input)) journalError_('請重新送出資料。');
  if (method === 'POST' && path === '/api/teacher/login') return journalTeacherLogin_(input);
  if (method === 'POST' && path === '/api/logout') return {ok:true};
  // STATUS/INBOX are old POST routes but only read data and do not contend with uploads.
  var readsOnly = method === 'GET' || ['/api/student/login','/api/letters/inbox','/api/letters/status'].includes(path);
  var execute = function () { return journalRoute_(journalData_(),envelope.token,path,method,input); };
  var result = readsOnly ? execute() : journalLock_(execute);
  if (path === '/api/classroom' && result.pendingPhotos) {
    var lock = LockService.getScriptLock();
    if (lock.tryLock(1)) {
      try { journalDrainTrash_(journalData_()); }
      catch (error) { console.error('Journal photo cleanup will retry',error.name); }
      finally { lock.releaseLock(); }
    }
  }
  return result;
}

function journalRoute_(db,token,path,method,input) {
  if (method === 'POST' && ['/api/student/start','/api/student/login'].includes(path)) return journalStudentAccess_(db,path,input);
  var user = journalSession_(db,token);
  if (method === 'GET' && path === '/api/session') return {user:user,today:journalToday_()};
  if (!user) journalError_('請先登入。',401);

  var parts = path.split('/');
  var id = parts[3] || '';
  var teacher = user.role === 'teacher';
  if (method === 'GET' && parts[2] === 'photos' && JOURNAL_UUID.test(id) && parts.length === 4) {
    var photo = journalFindPhoto_(db,user,id).photo;
    if (photo.photo_withdrawn || !photo.drive_id) journalError_('找不到照片。',404);
    return read_(photo.drive_id);
  }
  if (!teacher) {
    var student = db.students.find(function (item) { return item.id === user.id; });
    if (path === '/api/observations') {
      return method === 'GET' ? {observations:journalPublicObservations_(db,user.id)} : journalSave_(db,student,input);
    }
    if (method === 'POST' && ['/api/letters','/api/letters/inbox','/api/letters/status','/api/letters/seen'].includes(path)) {
      return journalMailbox_(db,student,path,input);
    }
  }
  if (method === 'POST' && parts[2] === 'observations' && JOURNAL_UUID.test(id) && parts[4] === 'photo' && parts.length === 5) {
    return journalSetPhoto_(db,user,id,input);
  }
  if (teacher) {
    if (method === 'GET' && path === '/api/teacher/letters') {
      var names = new Map(db.students.map(function (student) { return [student.id,student.name]; }));
      return {letters:db.letters.slice().sort(function (a,b) {
        return Number(Boolean(a.replied_at)) - Number(Boolean(b.replied_at)) || journalLetterOrder_(a,b);
      }).map(function (letter) { return {...journalLetterView_(letter),name:names.get(letter.student_id)}; })};
    }
    if (method === 'POST' && parts[2] === 'teacher' && id === 'letters' && JOURNAL_UUID.test(parts[4] || '') && parts.length === 5) {
      return journalReply_(db,parts[4],input);
    }
    if (method === 'GET' && path === '/api/classroom') return journalClass_(db);
    if (parts[2] === 'classroom' && JOURNAL_UUID.test(id)) {
      var profile = db.students.find(function (item) { return item.id === id; });
      if (!profile) journalError_('找不到這位學生。',404);
      if (method === 'GET' && parts.length === 4) return journalStudentDetail_(db,profile);
      if (method === 'POST' && parts.length === 6 && parts[4] === 'observations' && parts[5] === 'delete') {
        return journalDeleteObservation_(db,profile,input);
      }
      if (method === 'POST' && parts.length === 5) {
        if (parts[4] === 'delete') return journalDeleteStudent_(db,profile,input);
        if (parts[4] === 'observations') return journalSave_(db,profile,input);
        if (parts[4] === 'seen') {
          var revision = input.revision;
          if (!Number.isSafeInteger(revision) || revision < 1) journalError_('請重新開啟學生的日記。');
          if (revision <= profile.revision && revision > profile.seen_revision) {
            profile.seen_revision = revision;
            journalWrite_(db);
          }
          return {ok:true};
        }
      }
    }
  }
  journalError_('找不到這個功能。',404);
}
