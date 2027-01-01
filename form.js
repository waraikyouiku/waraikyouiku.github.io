// Web3Formsのアクセスキー（公開してよいキー）
const ACCESS_KEY = 'bd0370ab-9f34-489f-9fcb-490a92093914';

// 資料請求のあと、その場で渡すPDF（空のときは「メールでお送りします」と表示）
const PDF_SCHOOL = ''; // 学校向けの紹介資料。金額が決まったら '〇〇.pdf' を入れる
const PDF_KENSHU = 'kenshu-annai.pdf'; // 企業研修のご案内
const KENSHU_TOPIC = '企業研修・コミュニケーション講座';

const form = document.getElementById('contact-form');
const button = form.querySelector('button[type="submit"]');
const result = document.getElementById('form-result');
const message = form.querySelector('textarea[name="message"]');
const org = form.querySelector('input[name="学校名・会社名など"]');
const boxes = [...form.querySelectorAll('input[name="希望の内容"]')];
const shiryoBox = boxes.find((box) => box.value === '資料請求');
const modeButtons = [...document.querySelectorAll('.mode-btn')];

// 資料請求にチェックがあれば、入力を短くする（ご相談内容は任意、学校名は必須）
function updateMode() {
  const shiryo = shiryoBox.checked;
  form.classList.toggle('is-shiryo', shiryo);
  message.required = !shiryo;
  org.required = shiryo;
  modeButtons.forEach((b) => {
    const on = b.dataset.mode === 'shiryo' ? shiryo : (!shiryo && boxes.some((x) => x.checked));
    b.setAttribute('aria-pressed', String(on));
  });
}

// 各ページのボタンから来たとき、希望の内容に先にチェックを入れる（?topic=落語教育,資料請求 のように複数可）
const topics = (new URLSearchParams(location.search).get('topic') || '').split(',').map((t) => t.trim()).filter(Boolean);
boxes.forEach((box) => { if (topics.includes(box.value)) box.checked = true; });

modeButtons.forEach((b) => b.addEventListener('click', () => {
  if (b.dataset.mode === 'shiryo') {
    shiryoBox.checked = true;
  } else {
    shiryoBox.checked = false;
    if (!boxes.some((x) => x.checked)) boxes.find((x) => x.value === '相談して決めたい').checked = true;
  }
  updateMode();
  if (typeof gtag === 'function') gtag('event', 'cta_click', { cta_name: b.dataset.mode === 'shiryo' ? '資料請求_フォーム入口' : '相談_フォーム入口', page_path: location.pathname });
  form.querySelector('input[name="name"]').focus();
}));
boxes.forEach((box) => box.addEventListener('change', updateMode));
updateMode();

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (button.disabled) return;
  if (!ACCESS_KEY) {
    result.textContent = '【確認用】入力内容に問題はありません。送信の設定前なので、メールは送られていません。';
    return;
  }

  const data = new FormData(form);
  const chosen = data.getAll('希望の内容');
  const shiryo = chosen.includes('資料請求');
  const wantsKenshu = chosen.includes(KENSHU_TOPIC);
  const hasMessage = (data.get('message') || '').trim() !== '';
  const fields = Object.fromEntries([...data].filter(([, value]) => value.trim() !== ''));
  if (chosen.length) fields['希望の内容'] = chosen.join('、');
  if (document.referrer.startsWith(location.origin)) fields['見ていたページ'] = new URL(document.referrer).pathname;
  const kind = shiryo ? (hasMessage ? '資料請求・ご相談' : '資料請求') : 'ご相談';

  button.disabled = true;
  result.textContent = '送信しています…';
  try {
    const response = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ access_key: ACCESS_KEY, subject: `【${kind}】笑い教育 HPより`, from_name: '笑い教育 HP', ...fields }),
    });
    const reply = await response.json();
    if (!response.ok || !reply.success) throw new Error(reply.message);
    if (typeof gtag === 'function') gtag('event', 'generate_lead', { lead_type: kind });
    form.reset();
    updateMode();

    if (!shiryo) {
      result.textContent = '送信しました。ご相談ありがとうございます。内容を確認し、メールでご連絡します。';
      return;
    }
    const parts = ['<p>送信しました。資料請求ありがとうございます。</p>'];
    const schoolWanted = !wantsKenshu || chosen.some((t) => t !== KENSHU_TOPIC && t !== '資料請求');
    if (wantsKenshu && PDF_KENSHU) parts.push(`<p><a class="button" href="${escapeHtml(PDF_KENSHU)}" target="_blank" rel="noopener">企業研修のご案内（PDF）を開く</a></p>`);
    if (schoolWanted && PDF_SCHOOL) parts.push(`<p><a class="button" href="${escapeHtml(PDF_SCHOOL)}" target="_blank" rel="noopener">笑い教育のご案内（PDF）を開く</a></p>`);
    if (schoolWanted && !PDF_SCHOOL) parts.push('<p>詳しいプランと料金がわかる資料を、メールでお送りします。</p>');
    if (hasMessage) parts.push('<p>ご相談の内容も確認し、メールでご連絡します。</p>');
    result.innerHTML = parts.join('');
  } catch {
    result.textContent = '送信できませんでした。入力内容は残っています。時間をおいてもう一度お試しいただくか、waraikyouiku@gmail.com までメールでご連絡ください。';
  } finally {
    button.disabled = false;
  }
});
