// Tờ "Ghi lỗi": một tờ notepad vuông nhỏ nổi giữa màn hình.
// Gặp lỗi thì gõ vào, chữ tự lưu trên máy (localStorage). Bấm "Chép" rồi dán gửi Claude để sửa.
//
// Mẹo học HTML/CSS: giao diện nằm trong chuỗi HTML ở hàm openBugNote, kiểu dáng nằm trong CSS bên dưới.
// Thử đổi màu nền --paper hoặc khoảng cách dòng 26px rồi mở lại app xem nó đổi ra sao.

const KEY = 'lichviet.ghiloi';
const MAU = 'ngày | Text/Script | dòng đã gõ | app ra | mình muốn ra\n';

const CSS = `
.gl-bd{position:fixed;inset:0;background:rgba(0,0,0,.3);z-index:60}
.gl-box{--paper:#fff8c4;--line:#e8dc8a;position:fixed;z-index:61;left:50%;top:50%;
  transform:translate(-50%,-50%);width:min(86vw,340px);aspect-ratio:1/1;
  background:var(--paper);border-radius:6px;box-shadow:0 10px 30px rgba(0,0,0,.25);
  display:flex;flex-direction:column;overflow:hidden;color:#3a3420}
.gl-top{display:flex;align-items:center;gap:6px;padding:8px 10px;background:#f3e88f;
  font:600 13px system-ui}
.gl-top span{flex:1}
.gl-top button{font:500 13px system-ui;color:#6b5d10;padding:4px 8px;border-radius:6px;background:rgba(0,0,0,.06)}
.gl-txt{flex:1;width:100%;border:0;outline:none;resize:none;padding:2px 12px;
  background:repeating-linear-gradient(var(--paper) 0 25px,var(--line) 25px 26px);
  background-attachment:local;font:14px/26px ui-monospace,Menlo,monospace;color:inherit}
@media (prefers-color-scheme:dark){.gl-box{--paper:#3b3622;--line:#4d4730;color:#f2ead0}
  .gl-top{background:#4a4428}.gl-top button{color:#f2ead0;background:rgba(255,255,255,.08)}}
`;

export function openBugNote() {
  if (document.querySelector('.gl-box')) return;        // đang mở rồi
  if (!document.getElementById('gl-css')) {
    const st = document.createElement('style'); st.id = 'gl-css'; st.textContent = CSS;
    document.head.appendChild(st);
  }
  let saved = '';
  try { saved = localStorage.getItem(KEY) || ''; } catch (e) {}

  const bd = document.createElement('div'); bd.className = 'gl-bd';
  const box = document.createElement('div'); box.className = 'gl-box';
  box.innerHTML = `
    <div class="gl-top">
      <span>Ghi lỗi</span>
      <button id="glMau">+ Mẫu</button>
      <button id="glCopy">Chép</button>
      <button id="glClose">Đóng</button>
    </div>
    <textarea class="gl-txt" id="glTxt" spellcheck="false"
      placeholder="Gặp lỗi thì ghi vào đây...&#10;Bấm + Mẫu để chèn dòng mẫu."></textarea>`;
  document.body.append(bd, box);

  const txt = box.querySelector('#glTxt');
  txt.value = saved;
  const save = () => { try { localStorage.setItem(KEY, txt.value); } catch (e) {} };
  const close = () => { save(); bd.remove(); box.remove(); };

  txt.addEventListener('input', save);                   // gõ tới đâu lưu tới đó
  bd.addEventListener('click', close);
  box.querySelector('#glClose').addEventListener('click', close);
  box.querySelector('#glMau').addEventListener('click', () => {
    if (txt.value && !txt.value.endsWith('\n')) txt.value += '\n';
    txt.value += MAU; save(); txt.focus();
  });
  box.querySelector('#glCopy').addEventListener('click', () => {
    const t = msg => (window.LichVietApp ? window.LichVietApp.toast(msg) : console.log(msg));
    if (!txt.value.trim()) { t('Chưa có gì để chép'); return; }
    navigator.clipboard.writeText(txt.value).then(() => t('Đã chép, dán gửi Claude nhé'), () => {
      txt.select(); t('Không chép được, bôi đen rồi chép tay');
    });
  });
}
