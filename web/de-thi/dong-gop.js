/* Trang /de-thi/dong-gop: người ngoài gửi ảnh đề thi.
   Nén ảnh ngay trên máy (cạnh dài ≤ 2400 px, JPEG), xin link tải lên ở /api/dong-gop/xin rồi PUT thẳng từng ảnh. */
(function () {
  var f = document.getElementById('dgForm');
  if (!f) return;
  var o = document.getElementById('dgAnh'), xem = document.getElementById('dgXem'), tt = document.getElementById('dgTt'),
      nut = document.getElementById('dgGui'), keo = document.getElementById('dgKeo');
  var MAX = 15, CANH = 2400;
  var ds = [];   /* { file, url } */

  var q = new URLSearchParams(location.search).get('mon');
  if (q && f.mon.querySelector('option[value="' + q.replace(/[^a-z0-9-]/g, '') + '"]')) f.mon.value = q;

  function bao(t, loi) { tt.textContent = t; tt.className = 'dg-tt' + (loi ? ' loi' : ''); tt.hidden = !t; }
  function ve() {
    xem.innerHTML = '';
    ds.forEach(function (x, i) {
      var d = document.createElement('div'); d.className = 'dg-o';
      d.innerHTML = '<img alt=""><span class="so">' + (i + 1) + '</span>'
        + '<button type="button" class="tr" title="Lên trước" aria-label="Lên trước">‹</button>'
        + '<button type="button" class="xo" title="Bỏ ảnh này" aria-label="Bỏ ảnh này">×</button>';
      d.querySelector('img').src = x.url;
      d.querySelector('.xo').onclick = function () { URL.revokeObjectURL(x.url); ds.splice(i, 1); ve(); };
      d.querySelector('.tr').onclick = function () { if (i) { ds.splice(i - 1, 0, ds.splice(i, 1)[0]); ve(); } };
      if (!i) d.querySelector('.tr').hidden = true;
      xem.appendChild(d);
    });
    keo.classList.toggle('co', ds.length > 0);
    document.getElementById('dgDem').textContent = ds.length ? ds.length + ' ảnh. Kéo thêm ảnh, hoặc bấm “‹” để đổi thứ tự trang.' : '';
  }
  function them(files) {
    var bo = 0;
    Array.prototype.forEach.call(files || [], function (file) {
      if (!/^image\//.test(file.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)) { bo++; return; }
      if (ds.length >= MAX) { bo++; return; }
      ds.push({ file: file, url: URL.createObjectURL(file) });
    });
    ve();
    bao(bo ? 'Đã bỏ ' + bo + ' tệp (không phải ảnh, hoặc quá ' + MAX + ' ảnh một lần gửi).' : '', !!bo);
  }
  o.addEventListener('change', function () { them(o.files); o.value = ''; });
  ['dragenter', 'dragover'].forEach(function (e) { keo.addEventListener(e, function (ev) { ev.preventDefault(); keo.classList.add('tren'); }); });
  ['dragleave', 'drop'].forEach(function (e) { keo.addEventListener(e, function (ev) { ev.preventDefault(); keo.classList.remove('tren'); }); });
  keo.addEventListener('drop', function (ev) { them(ev.dataTransfer && ev.dataTransfer.files); });

  function nen(file) {
    return new Promise(function (ok, hong) {
      var im = new Image();
      im.onload = function () {
        var k = Math.min(1, CANH / Math.max(im.naturalWidth, im.naturalHeight));
        var c = document.createElement('canvas');
        c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
        c.toBlob(function (b) { b ? ok(b) : hong(new Error('nen')); }, 'image/jpeg', 0.86);
      };
      im.onerror = function () { hong(new Error('doc_anh')); };
      im.src = URL.createObjectURL(file);
    });
  }
  var LOI = {
    thieu_mon: 'Chọn môn học.', so_anh_sai: 'Chọn từ 1 đến ' + MAX + ' ảnh.', qua_nhieu: 'Bạn đã gửi nhiều lần trong một giờ, thử lại sau nhé.',
    chua_cau_hinh: 'Máy chủ chưa sẵn sàng nhận ảnh, thử lại sau.', khong_ghi_duoc: 'Máy chủ chưa lưu được, thử lại sau.', khong_ky_duoc: 'Máy chủ chưa lưu được, thử lại sau.'
  };

  f.addEventListener('submit', async function (ev) {
    ev.preventDefault();
    if (!f.mon.value) { bao('Chọn môn học của đề.', true); f.mon.focus(); return; }
    if (!ds.length) { bao('Thêm ít nhất một ảnh đề thi.', true); return; }
    if (!f.dongy.checked) { bao('Đánh dấu ô xác nhận ở cuối form trước khi gửi.', true); return; }
    nut.disabled = true;
    try {
      bao('Đang nén ảnh…');
      var blobs = [];
      for (var i = 0; i < ds.length; i++) {
        try { blobs.push(await nen(ds[i].file)); }
        catch (e) { throw new Error('Ảnh số ' + (i + 1) + ' không mở được trên trình duyệt này (ảnh HEIC của iPhone: chụp lại ở chế độ JPEG hoặc chụp màn hình ảnh đó).'); }
      }
      bao('Đang gửi thông tin…');
      var opt = f.mon.options[f.mon.selectedIndex];
      var r = await fetch('/api/dong-gop/xin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        mon: f.mon.value, mon_ten: opt ? opt.textContent : '', nam_hoc: f.nam_hoc.value, loai: f.loai.value,
        ghi_chu: f.ghi_chu.value, ten: f.ten.value, lien_he: f.lien_he.value, so_anh: blobs.length, kieu: 'image/jpeg', web: f.web.value }) });
      var d = null; try { d = await r.json(); } catch (e) { d = null; }
      if (!d || !d.ok) throw new Error(d ? (LOI[d.reason] || 'Không gửi được (' + d.reason + ').') : 'Máy chủ không phản hồi (' + r.status + '), thử lại sau.');
      for (var j = 0; j < (d.links || []).length; j++) {
        bao('Đang tải ảnh ' + (j + 1) + '/' + d.links.length + '…');
        var u = await fetch(d.links[j], { method: 'PUT', headers: { 'Content-Type': 'image/jpeg', 'x-upsert': 'true' }, body: blobs[j] });
        if (!u.ok) throw new Error('Tải ảnh số ' + (j + 1) + ' bị lỗi (' + u.status + '). Kiểm tra mạng rồi gửi lại.');
      }
      ds.forEach(function (x) { URL.revokeObjectURL(x.url); }); ds = []; ve();
      f.reset();
      if (q) f.mon.value = q;
      bao('');
      document.getElementById('dgXong').hidden = false;
      document.getElementById('dgXong').scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (e) {
      bao(e.message || String(e), true);
    } finally { nut.disabled = false; }
  });
  document.getElementById('dgLai').onclick = function () { document.getElementById('dgXong').hidden = true; f.scrollIntoView({ behavior: 'smooth' }); };
})();
