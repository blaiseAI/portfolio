/* contact: sent through Web3Forms from the page, so the visitor stays here */
(function () {
  var form = document.getElementById('contactForm');
  if (!form) return;
  var status = document.getElementById('contactStatus');
  var send = document.getElementById('contactSend');
  var sent = document.getElementById('contactSent');
  var setStatus = function (text, isErr) { status.textContent = text; status.classList.toggle('err', !!isErr); };

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var data = new FormData(form);
    if (data.get('botcheck')) return;
    send.disabled = true;
    setStatus('Sending…');
    fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(Object.fromEntries(data))
    })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok && j.success !== false, j: j }; }); })
      .then(function (res) {
        if (!res.ok) throw new Error((res.j && res.j.message) || 'failed');
        var name = String(data.get('name') || '').trim().split(/\s+/)[0];
        document.getElementById('contactSentTitle').textContent = name ? 'Thanks, ' + name + '. I’ll reply soon.' : 'Thanks, I’ll reply soon.';
        document.getElementById('contactSentNote').textContent = 'It’s in my inbox now. I’ll write back to ' + data.get('email') + '.';
        form.reset();
        form.hidden = true; sent.hidden = false; sent.focus();
        setStatus('Goes straight to my inbox.');
      })
      .catch(function () {
        setStatus('That didn’t send. Try again, or email seblaise@duck.com.', true);
      })
      .then(function () { send.disabled = false; });
  });

  document.getElementById('contactAgain').addEventListener('click', function () {
    sent.hidden = true; form.hidden = false;
    document.getElementById('contactName').focus();
  });
})();
