/* Local card-image + generic 3D model pairing for the mobile viewer.
 * The PNG is treated as a reference/preview image, not as a mesh container. */
(function () {
  'use strict';
  const dbName = 'tsukuyomi-card-model-pairs-v1';
  const openDb = () => new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('Trình duyệt không hỗ trợ lưu cặp model.'));
    const req = indexedDB.open(dbName, 1);
    req.onupgradeneeded = () => { const db = req.result; if (!db.objectStoreNames.contains('pairs')) db.createObjectStore('pairs', { keyPath: 'id' }); };
    req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
  });
  const transact = async (mode, fn) => { const db = await openDb(); return new Promise((resolve, reject) => { const tx = db.transaction('pairs', mode); const store = tx.objectStore('pairs'); let result; try { result = fn(store); } catch (e) { reject(e); db.close(); return; } tx.oncomplete = () => { db.close(); resolve(result); }; tx.onerror = () => { db.close(); reject(tx.error); }; }); };
  const all = async () => { const db = await openDb(); return new Promise((resolve, reject) => { const r = db.transaction('pairs').objectStore('pairs').getAll(); r.onsuccess = () => { db.close(); resolve(r.result || []); }; r.onerror = () => { db.close(); reject(r.error); }; }); };
  const root = document.createElement('section'); root.id = 'card-model-pairing';
  root.style.cssText = 'position:fixed;inset:5vh 4vw;z-index:60;display:none;overflow:auto;padding:14px;border:1px solid #7788;border-radius:16px;background:#111722;color:#f4f6fb;box-shadow:0 12px 50px #000b;font:14px/1.45 system-ui';
  root.innerHTML = '<header style="display:flex;align-items:center;justify-content:space-between;gap:8px"><b>Card + Model 3D</b><button type="button" data-close>Đóng</button></header><p style="opacity:.8">Nạp PNG card để đọc phần thông tin và ảnh xem trước được nhúng. Để hiển thị model 3D đầy đủ, hãy ghép model FBX/GLB/glTF/OBJ mà bạn có quyền sử dụng; trình xem không tự trích xuất tài nguyên từ game. Ảnh card không được chuyển thành mesh.</p><label style="display:block;margin:12px 0">Ảnh card / ảnh tham chiếu<br><input data-card type="file" accept="image/png,image/jpeg,image/webp"></label><label style="display:block;margin:12px 0">Model 3D tương ứng<br><input data-model type="file" accept=".fbx,.glb,.gltf,.obj,.mtl,.bin,.png,.jpg,.jpeg,.webp"></label><label style="display:block;margin:12px 0">Tên hiển thị<br><input data-name type="text" maxlength="80" placeholder="Tên nhân vật / model" style="box-sizing:border-box;width:100%;padding:9px;border-radius:8px"></label><div data-preview style="display:none;margin:10px 0"><img data-image alt="Ảnh card" style="max-width:100%;max-height:180px;object-fit:contain;border-radius:10px"><div data-meta style="margin-top:8px;padding:9px;border:1px solid #6677;border-radius:9px"></div><div data-files style="opacity:.8;margin-top:5px"></div></div><button type="button" data-save>Lưu cặp card + model</button><p data-status role="status" style="white-space:pre-wrap"></p><hr><b>Thư viện cặp đã lưu</b><div data-list style="display:grid;gap:8px;margin-top:10px"></div>';
  document.body.appendChild(root);
  const cardInput = root.querySelector('[data-card]'), modelInput = root.querySelector('[data-model]'), nameInput = root.querySelector('[data-name]'), preview = root.querySelector('[data-preview]'), img = root.querySelector('[data-image]'), meta = root.querySelector('[data-meta]'), filesText = root.querySelector('[data-files]'), status = root.querySelector('[data-status]'), list = root.querySelector('[data-list]');
  let cardFile = null, modelFiles = [], cardInfo = null;
  const readCardInfo = async file => {
    if (!window.KKCard || typeof window.KKCard.parseCard !== 'function') return null;
    try { return window.KKCard.parseCard(await file.arrayBuffer()); } catch (_) { return null; }
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const say = s => { status.textContent = s; };
  cardInput.addEventListener('change', async () => { cardFile = cardInput.files[0] || null; cardInfo = null; if (!cardFile) return; img.src = URL.createObjectURL(cardFile); preview.style.display = 'block'; filesText.textContent = 'Đang đọc: ' + cardFile.name; cardInfo = await readCardInfo(cardFile); if (cardInfo && cardInfo.isCard) { meta.textContent = 'Nhận diện: ' + cardInfo.product + ' · ' + (cardInfo.kind || 'card') + ' · Phiên bản: ' + (cardInfo.version || 'không rõ') + (cardInfo.name ? ' · Tên: ' + cardInfo.name : '') + '. Đã đọc metadata; chưa dựng mesh 3D.'; if (!nameInput.value) nameInput.value = cardInfo.name || cardFile.name.replace(/\.[^.]+$/, ''); } else { meta.textContent = 'Chưa nhận diện được cấu trúc card. Vẫn có thể lưu ảnh làm ảnh tham chiếu.'; if (!nameInput.value) nameInput.value = cardFile.name.replace(/\.[^.]+$/, ''); } filesText.textContent = 'Ảnh: ' + cardFile.name; });
  modelInput.addEventListener('change', () => { modelFiles = Array.from(modelInput.files || []); filesText.textContent = (cardFile ? 'Ảnh: ' + cardFile.name + ' · ' : '') + 'Model: ' + modelFiles.map(f => f.name).join(', '); });
  async function refresh() {
    try { const pairs = await all(); list.innerHTML = ''; if (!pairs.length) { list.textContent = 'Chưa có cặp nào được lưu.'; return; }
      pairs.sort((a,b) => b.updated - a.updated).forEach(p => { const item = document.createElement('div'); item.style.cssText = 'display:flex;align-items:center;gap:9px;padding:8px;border:1px solid #6677;border-radius:10px'; const thumb = document.createElement('img'); thumb.alt=''; thumb.src=URL.createObjectURL(p.cardBlob); thumb.style.cssText='width:54px;height:54px;object-fit:cover;border-radius:7px'; const info = document.createElement('div'); info.style.cssText='flex:1;min-width:0'; info.innerHTML='<b>'+esc(p.name)+'</b><div style="font-size:11px;opacity:.75">'+esc(p.modelNames.join(', '))+'</div>'; const open = document.createElement('button'); open.textContent='Mở model'; open.addEventListener('click', async()=>{ try { say('Đang mở '+p.name+'…'); const files = p.modelFiles.map(f=>new File([f.blob],f.name,{type:f.type||'application/octet-stream'})); if (!window.TsukuyomiMobileImporter) throw new Error('Importer 3D chưa sẵn sàng.'); await window.TsukuyomiMobileImporter.load(files); say('Đã gửi model vào trình xem. Ảnh card được dùng làm ảnh tham chiếu.'); } catch(e){say('Lỗi: '+e.message);} }); const del = document.createElement('button'); del.textContent='Xóa'; del.addEventListener('click',async()=>{await transact('readwrite',s=>s.delete(p.id));refresh();}); item.append(thumb,info,open,del); list.append(item); });
    } catch(e) { list.textContent = 'Không đọc được thư viện: '+e.message; }
  }
  root.querySelector('[data-save]').addEventListener('click', async () => {
    if (!cardFile) return say('Hãy chọn ảnh card PNG/JPG trước.');
    if (!modelFiles.some(f => /\.(fbx|glb|gltf|obj)$/i.test(f.name))) return say('Hãy chọn ít nhất một model FBX, GLB, glTF hoặc OBJ.');
    try { const id = (crypto.randomUUID ? crypto.randomUUID() : Date.now()+'-'+Math.random().toString(16).slice(2)); const name = nameInput.value.trim() || cardFile.name;
      const pair = { id, name, cardName:cardFile.name, cardBlob:cardFile, cardInfo:cardInfo ? {isCard:!!cardInfo.isCard,product:cardInfo.product||null,version:cardInfo.version||null,kind:cardInfo.kind||null,name:cardInfo.name||null,header:cardInfo.header||null} : null, modelNames:modelFiles.map(f=>f.name), modelFiles:modelFiles.map(f=>({name:f.name,type:f.type,blob:f})), updated:Date.now() };
      await transact('readwrite',s=>s.put(pair)); say('Đã lưu cặp '+name+' trên thiết bị này.'); await refresh();
    } catch(e) { say('Không lưu được: '+e.message); }
  });
  root.querySelector('[data-close]').addEventListener('click',()=>root.style.display='none');
  const button = document.createElement('button'); button.type='button'; button.textContent='▣ Card'; button.title='Ghép ảnh tham chiếu với model 3D'; button.addEventListener('click',()=>{root.style.display='block';refresh();});
  const top = document.getElementById('top'); if (top) top.appendChild(button);
  window.TsukuyomiCardModelPairs = { open:()=>{root.style.display='block';refresh();}, list:all };
})();
