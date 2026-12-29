// Web3Formsのアクセスキー（公開してよいキー）
const ACCESS_KEY = 'bd0370ab-9f34-489f-9fcb-490a92093914';

const form = document.getElementById('contact-form');
const button = form.querySelector('button');
const result = document.getElementById('form-result');

// 授業ページの「この内容で相談する」から来たとき、希望の内容に先にチェックを入れる
const topic = new URLSearchParams(location.search).get('topic');
if (topic) {
  form.querySelectorAll('input[name="希望の内容"]').forEach((box) => {
    if (box.value === topic) box.checked = true;
  });
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (button.disabled) return;
  if (!ACCESS_KEY) {
    result.textContent = '【確認用】入力内容に問題はありません。送信の設定前なので、メールは送られていません。';
    return;
  }

  const data = new FormData(form);
  const topics = data.getAll('希望の内容').join('、');
  const fields = Object.fromEntries([...data].filter(([, value]) => value.trim() !== ''));
  if (topics) fields['希望の内容'] = topics;

  button.disabled = true;
  result.textContent = '送信しています…';
  try {
    const response = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ access_key: ACCESS_KEY, subject: '【HPからのご相談】笑い教育', from_name: '笑い教育 HP', ...fields }),
    });
    const reply = await response.json();
    if (!response.ok || !reply.success) throw new Error(reply.message);
    form.reset();
    result.textContent = '送信しました。ご相談ありがとうございます。内容を確認し、メールでご連絡します。';
  } catch {
    result.textContent = '送信できませんでした。入力内容は残っています。時間をおいてもう一度お試しいただくか、waraikyouiku@gmail.com までメールでご連絡ください。';
  } finally {
    button.disabled = false;
  }
});
