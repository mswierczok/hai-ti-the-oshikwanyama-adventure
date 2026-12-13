let database;

async function db() {
  if (!database) {
    database = new Promise((resolve,reject)=>{
      const request = indexedDB.open('haiti-voice',1);
      request.onupgradeneeded = () => request.result.createObjectStore('audio');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }).catch(error=>{database=undefined;throw error;});
  }
  return database;
}

export async function getAudio(id) {
  const opened = await db();
  return new Promise((resolve,reject)=>{
    const request = opened.transaction('audio').objectStore('audio').get(id);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function writeAudio(entries) {
  if (!entries.length) return;
  const opened = await db();
  return new Promise((resolve,reject)=>{
    const transaction = opened.transaction('audio','readwrite');
    const storage = transaction.objectStore('audio');
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(transaction.error);
    for (const [id,blob] of entries) storage.put(blob,id);
  });
}

function asDataURL(blob) {
  return new Promise((resolve,reject)=>{
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
export async function encodeAudio(ids) {
  const entries = [];
  for (const id of ids) {
    const blob = await getAudio(id);
    if (blob) entries.push([id,await asDataURL(blob)]);
  }
  return entries;
}
export function decodeAudio(entries, allowed) {
  if (!Array.isArray(entries)) return [];
  return entries.map(([id,url])=>{
    if (!allowed.includes(id) || typeof url!=='string') throw new Error('The backup contains an invalid audio entry.');
    const match = /^data:(audio\/[a-z\d.+-]+(?:;codecs=[a-z\d.+-]+)?|application\/octet-stream);base64,([A-Za-z0-9+/=]+)$/i.exec(url);
    if (!match) throw new Error('The backup contains an invalid audio file.');
    const bytes = Uint8Array.from(atob(match[2]), char=>char.charCodeAt(0));
    return [id,new Blob([bytes],{type:match[1]})];
  });
}
