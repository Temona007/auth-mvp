/**
 * DEVICEBOUND™ — Main Application
 * Flow: Scan → Agreement → Biometric → Sign → Pass → Verify
 */
(function () {
  const API_BASE = window.location.port === '3000' ? '' : '';

  let currentAgreement = null;

  // View navigation
  function showView(id) {
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    const el = document.getElementById(id);
    if (el) el.classList.add('active');
  }

  // Scan → Load agreement
  function initScanView() {
    const input = document.getElementById('agreement-id');
    const btnLoad = document.getElementById('btn-load');

    function loadAgreement() {
      const id = (input.value || '').trim();
      if (!id) {
        input.focus();
        input.style.animation = 'none';
        input.offsetHeight;
        input.style.animation = 'shake 0.4s ease';
        return;
      }

      const agreement = getAgreement(id);
      if (!agreement) {
        alert('Agreement not found. Try: NDA-001, EVENT-002, or CONSENT-003');
        return;
      }

      currentAgreement = agreement;
      showAgreementView(agreement);
    }

    btnLoad.addEventListener('click', loadAgreement);
    input.addEventListener('keydown', (e) => e.key === 'Enter' && loadAgreement());

    function checkHashAndLoad() {
      const hash = window.location.hash;
      const match = hash.match(/#agreement\/([^/]+)/i);
      if (match) {
        input.value = match[1];
        loadAgreement();
      }
    }

    checkHashAndLoad();
    window.addEventListener('hashchange', checkHashAndLoad);
  }

  function showAgreementView(agreement) {
    document.getElementById('agreement-type').textContent = agreement.type;
    document.getElementById('agreement-title').textContent = agreement.title;
    document.getElementById('agreement-summary').textContent = agreement.summary;
    document.getElementById('agreement-date').textContent = agreement.date;
    document.getElementById('agreement-id-display').textContent = agreement.id;
    showView('view-agreement');
  }

  function initAgreementView() {
    document.getElementById('back-from-agreement').addEventListener('click', () => {
      showView('view-scan');
      document.getElementById('agreement-id').value = '';
    });

    document.getElementById('btn-sign').addEventListener('click', () => {
      if (!currentAgreement) return;
      startBiometricFlow();
    });
  }

  // Biometric gate + sign
  function startBiometricFlow() {
    showView('view-biometric');

    const circle = document.getElementById('biometric-circle');
    const status = document.getElementById('biometric-status');
    const hint = document.getElementById('biometric-hint');
    const icon = document.getElementById('biometric-icon');

    status.textContent = 'Authenticating...';
    hint.textContent = 'Use Face ID, Touch ID, or device biometrics';
    icon.textContent = '👤';
    circle.classList.remove('success');

    // Simulate biometric check (2s) then sign
    // In production: integrate WebAuthn navigator.credentials.get()
    const timeout = setTimeout(async () => {
      try {
        status.textContent = 'Creating signature...';
        icon.textContent = '✱';

        const token = await signAgreement(currentAgreement.id);
        circle.classList.add('success');
        status.textContent = 'Success!';
        hint.textContent = 'Device-bound signature created';

        setTimeout(() => showPassView(token), 800);
      } catch (err) {
        console.error(err);
        status.textContent = 'Signing failed';
        hint.textContent = err.message || 'Please try again';
        icon.textContent = '⚠';
      }
    }, 2000);
  }

  function showPassView(token) {
    document.getElementById('pass-agreement-name').textContent =
      currentAgreement ? currentAgreement.title : 'Agreement signed';
    document.getElementById('pass-token').textContent = token;

    const container = document.getElementById('qr-container');
    container.innerHTML = '';
    if (typeof QRCode !== 'undefined') {
      const qrDiv = document.createElement('div');
      qrDiv.style.width = '180px';
      qrDiv.style.height = '180px';
      qrDiv.style.margin = '0 auto';
      container.appendChild(qrDiv);
      new QRCode(qrDiv, { text: token, width: 180, height: 180 });
    }

    showView('view-pass');
  }

  function initPassView() {
    document.getElementById('back-from-pass').addEventListener('click', () => {
      showView('view-scan');
      currentAgreement = null;
      document.getElementById('agreement-id').value = '';
    });
  }

  // Verify
  function initVerifyView() {
    const input = document.getElementById('verify-token');
    const btn = document.getElementById('btn-verify');
    const result = document.getElementById('verify-result');
    const message = document.getElementById('verify-message');
    const details = document.getElementById('verify-details');

    document.getElementById('verify-home').addEventListener('click', (e) => {
      e.preventDefault();
      showView('view-scan');
      window.location.hash = '';
    });

    async function doVerify() {
      const tokenStr = (input.value || '').trim();
      if (!tokenStr) {
        input.focus();
        return;
      }

      result.classList.add('hidden');
      btn.disabled = true;
      btn.textContent = 'Verifying...';

      try {
        const res = await fetch(`${API_BASE}/api/verify?token=${encodeURIComponent(tokenStr)}`);
        const data = await res.json();

        result.classList.remove('hidden');
        result.classList.toggle('valid', data.valid);
        result.classList.toggle('invalid', !data.valid);

        if (data.valid) {
          message.textContent = 'Valid — Pass holder verified';
          details.innerHTML = data.agreementId
            ? `<p><strong>Agreement:</strong> ${data.agreementId}</p><p><strong>Signed:</strong> ${data.signedAt || '—'}</p>`
            : '';
        } else {
          message.textContent = data.message || 'Invalid or expired pass';
          details.innerHTML = '';
        }
      } catch (err) {
        result.classList.remove('hidden');
        result.classList.add('invalid');
        result.classList.remove('valid');
        message.textContent = 'Verification failed — check connection';
        details.innerHTML = '';
      } finally {
        btn.disabled = false;
        btn.textContent = 'Verify';
      }
    }

    btn.addEventListener('click', doVerify);
    input.addEventListener('keydown', (e) => e.key === 'Enter' && doVerify());
  }

  // Verify page: /verify.html or ?verify=1 or #verify
  function checkVerifyRoute() {
    if (
      window.location.pathname.includes('verify') ||
      window.location.search.includes('verify') ||
      window.location.hash === '#verify'
    ) {
      showView('view-verify');
    }
  }

  // Init
  function init() {
    initScanView();
    initAgreementView();
    initPassView();
    initVerifyView();
    checkVerifyRoute();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
