/* Ngân hàng đề thi — nút "Ảnh gốc": mở ảnh chụp đề gốc trong khung xem (nhiều trang, phóng to, phím ← → Esc). */
(function () {
  var nut = document.querySelector('.goc-btn');
  var dl = document.getElementById('anh-goc');
  if (!nut || !dl) return;
  var ds = JSON.parse(dl.textContent || '[]');
  if (!ds.length) return;
  var i = 0, lb, img, dem, cuon;

  function dung() {
    lb = document.createElement('div');
    lb.className = 'lb';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Ảnh chụp đề gốc');
    lb.innerHTML =
      '<div class="lb-bar"><span class="lb-t">Ảnh chụp đề gốc</span><span class="lb-n"></span>' +
      '<span class="lb-g">Bấm vào ảnh để phóng to</span>' +
      '<button type="button" class="lb-x" aria-label="Đóng">✕</button></div>' +
      '<div class="lb-cuon"><img alt="Ảnh chụp đề gốc"></div>' +
      (ds.length > 1 ? '<button type="button" class="lb-p" aria-label="Trang trước">‹</button><button type="button" class="lb-s" aria-label="Trang sau">›</button>' : '');
    document.body.appendChild(lb);
    img = lb.querySelector('img');
    dem = lb.querySelector('.lb-n');
    cuon = lb.querySelector('.lb-cuon');
    lb.querySelector('.lb-x').onclick = dong;
    var p = lb.querySelector('.lb-p'), s = lb.querySelector('.lb-s');
    if (p) p.onclick = function () { den(i - 1); };
    if (s) s.onclick = function () { den(i + 1); };
    img.onclick = function () { lb.classList.toggle('to'); };
    cuon.onclick = function (e) { if (e.target === cuon) dong(); };
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') dong();
      else if (e.key === 'ArrowLeft') den(i - 1);
      else if (e.key === 'ArrowRight') den(i + 1);
    });
  }
  function den(k) {
    i = (k + ds.length) % ds.length;
    lb.classList.remove('to');
    img.src = ds[i];
    dem.textContent = ds.length > 1 ? 'Trang ' + (i + 1) + '/' + ds.length : '';
    cuon.scrollTop = 0;
  }
  function mo() {
    if (!lb) dung();
    lb.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    den(i);
    lb.querySelector('.lb-x').focus();
  }
  function dong() {
    lb.hidden = true;
    document.documentElement.style.overflow = '';
    nut.focus();
  }
  nut.addEventListener('click', mo);
})();
