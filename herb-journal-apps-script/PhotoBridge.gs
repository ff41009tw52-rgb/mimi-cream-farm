var PHOTO_PUBLIC_MODULUS = 'c7aae5380ea1424e2547688c00edc4c891bceb502ed79d25589bf1b7413c23c3a7722fe5c311bd05e92a4240a38c5ed6e45d448fd17da849cbedb8be3d60566be9f00da743345c9d325219e36e33addd303b917258f53dc6951bab58f73f51deff7a9fecec50d7e025e45b75aca2d88a5a73882e36378c0e26865456710c35fb8367f58b307769074dabdbb19f33438ebac8c00fe796066a96d83f275eb64845276bbac551d7aa0e5665e2b742d604167462f42f632932daa2c7df7d13912e11645b17bdb1ba27664564e71a70d73df8f0a7644b59ab1fb679d7ab245f6dfd64f1624b6001f0707d78bd27a2c3fc8325d7fe6c2b9b5dd0b0c9cb0ca00a016cdf';
var PHOTO_FOLDER_NAME = '香草扦插觀察日記－學生照片';
var PHOTO_FOLDER_PROPERTY = 'HERB_PHOTO_FOLDER_ID';
var PHOTO_BYTES_MAX = 1200000;

function response_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function hex_(bytes) {
  return bytes.map(function (byte) { return (byte & 255).toString(16).padStart(2, '0'); }).join('');
}

function validSignature_(payload, signature) {
  if (typeof signature !== 'string' || !/^[a-f0-9]{512}$/.test(signature)) return false;
  var modulus = BigInt('0x' + PHOTO_PUBLIC_MODULUS);
  var value = BigInt('0x' + signature);
  if (value >= modulus) return false;
  var base = value;
  var result = BigInt(1);
  for (var exponent = 65537; exponent; exponent = exponent >>> 1) {
    if (exponent & 1) result = (result * base) % modulus;
    base = (base * base) % modulus;
  }
  var digest = hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, payload, Utilities.Charset.UTF_8));
  var digestInfo = '3031300d060960864801650304020105000420' + digest;
  var expected = '0001' + 'ff'.repeat((512 - 6 - digestInfo.length) / 2) + '00' + digestInfo;
  return result.toString(16).padStart(512, '0') === expected;
}

function folderId_() {
  var properties = PropertiesService.getScriptProperties();
  var id = properties.getProperty(PHOTO_FOLDER_PROPERTY);
  if (!id) throw new Error('PHOTO_FOLDER_NOT_INITIALIZED');
  return id;
}

function setupHerbPhotos() {
  var lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    var properties = PropertiesService.getScriptProperties();
    var existing = properties.getProperty(PHOTO_FOLDER_PROPERTY);
    if (existing) return existing;
    var folder = Drive.Files.create({name: PHOTO_FOLDER_NAME, mimeType: 'application/vnd.google-apps.folder'}, null, {fields:'id'});
    properties.setProperty(PHOTO_FOLDER_PROPERTY, folder.id);
    return folder.id;
  } finally {
    lock.releaseLock();
  }
}

function onlyAppPhoto_(id) {
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{10,128}$/.test(id)) throw new Error('INVALID_FILE_ID');
  var file = Drive.Files.get(id, {fields:'id,parents,trashed,mimeType'});
  if (file.trashed || file.mimeType !== 'image/jpeg' || !file.parents || file.parents.indexOf(folderId_()) === -1) {
    throw new Error('PHOTO_NOT_FOUND');
  }
  return file;
}

function upload_(data) {
  if (typeof data.name !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.jpg$/.test(data.name) ||
      typeof data.image !== 'string' || data.image.length > 1600000) throw new Error('INVALID_PHOTO');
  var bytes = Utilities.base64Decode(data.image);
  if (bytes.length < 4 || bytes.length > PHOTO_BYTES_MAX || hex_(bytes.slice(0, 3)) !== 'ffd8ff' ||
      hex_(bytes.slice(-2)) !== 'ffd9') throw new Error('INVALID_PHOTO');

  var parent = folderId_();
  var lock = LockService.getScriptLock();
  lock.waitLock(6000);
  try {
    var q = "'" + parent + "' in parents and name = '" + data.name + "' and trashed = false";
    var existing = Drive.Files.list({q:q,fields:'files(id)',pageSize:1}).files || [];
    if (existing.length) return {id:existing[0].id};
    var content = Utilities.newBlob(bytes, 'image/jpeg', data.name);
    var file = Drive.Files.create({name:data.name,parents:[parent],mimeType:'image/jpeg'},content,{fields:'id'});
    return {id:file.id};
  } finally {
    lock.releaseLock();
  }
}

function read_(id) {
  var response = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?alt=media', {
    headers:{Authorization:'Bearer ' + ScriptApp.getOAuthToken()},
    muteHttpExceptions:true
  });
  if (response.getResponseCode() !== 200) throw new Error('PHOTO_NOT_FOUND');
  var bytes = response.getContent();
  if (bytes.length > PHOTO_BYTES_MAX) throw new Error('INVALID_PHOTO');
  return {image:Utilities.base64Encode(bytes)};
}

function photoBridgePost_(event) {
  try {
    var text = event && event.postData ? event.postData.contents : '';
    if (!text || text.length > 1610000) return response_({ok:false,code:'INVALID_REQUEST'});
    var envelope = JSON.parse(text);
    if (typeof envelope.payload !== 'string' || typeof envelope.signature !== 'string') {
      return response_({ok:false,code:'INVALID_REQUEST'});
    }
    var request = JSON.parse(envelope.payload);
    if (request.audience !== 'herb-photo-storage' || !Number.isSafeInteger(request.issuedAt) ||
        Math.abs(Date.now() - request.issuedAt) > 120000 || !validSignature_(envelope.payload, envelope.signature)) {
      return response_({ok:false,code:'UNAUTHORIZED'});
    }
    var data = request.data || {};
    if (request.action === 'status') return response_({ok:true,data:{folderId:folderId_()}});
    if (request.action === 'put') return response_({ok:true,data:upload_(data)});
    if (request.action === 'get' || request.action === 'trash') {
      var file = onlyAppPhoto_(data.id);
      if (request.action === 'get') return response_({ok:true,data:read_(file.id)});
      Drive.Files.update({trashed:true},file.id,null,{fields:'id'});
      return response_({ok:true,data:{trashed:true}});
    }
    return response_({ok:false,code:'INVALID_REQUEST'});
  } catch (error) {
    var code = /^(PHOTO_FOLDER_NOT_INITIALIZED|PHOTO_NOT_FOUND|INVALID_PHOTO|INVALID_FILE_ID)$/.test(error.message)
      ? error.message : 'DRIVE_UNAVAILABLE';
    return response_({ok:false,code:code});
  }
}
