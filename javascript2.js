const USER_DATABASE = [
    
    {
      username: 'user1',
      password: '1111',
      upiId: '7225006612@ybl'
    },
    {
      username: 'user2',
      password: '2222',
      upiId: 'user2@upi',
      
    }
  ];

  let loggedInUser = null;
  let current    = '0';
  let operator   = null;
  let prev       = null;
  let resetNext  = false;
  let expression = '';

  function updateDisplay() {
    const d = document.getElementById('display');
    const e = document.getElementById('exprLine');
    let txt = current;
    if (txt !== 'Error' && txt.replace('-','').replace('.','').length > 12)
      txt = parseFloat(parseFloat(txt).toPrecision(10)).toString();
    d.textContent = txt;
    e.textContent = expression;
    const len = txt.length;
    d.style.fontSize = len > 11 ? 'clamp(22px,6vw,30px)'
                     : len >  8 ? 'clamp(28px,8vw,40px)'
                     : len >  6 ? 'clamp(32px,10vw,52px)'
                     : '';
  }

  function compute() {
    const a = prev, b = parseFloat(current);
    let r;
    if      (operator === '+')      r = a + b;
    else if (operator === '−') r = a - b;
    else if (operator === '×') r = a * b;
    else if (operator === '÷') { if (b === 0) { current = 'Error'; return; } r = a / b; }
    current   = parseFloat(r.toPrecision(12)).toString();
    prev      = parseFloat(current);
    resetNext = true;
  }

  function calc(key) {
    const OPS = ['+', '−', '×', '÷'];
    if (key === 'AC') {
      current = '0'; operator = null; prev = null; resetNext = false; expression = '';
    } else if (key === 'C') {
      if (current !== '0' && current !== 'Error') {
        current = current.slice(0, -1);
        if (current === '' || current === '-') current = '0';
      }
    } else if (key === '+/-') {
      if (current !== '0' && current !== 'Error')
        current = (parseFloat(current) * -1).toString();
    } else if (key === '%') {
      current = (parseFloat(current) / 100).toString();
      expression = '';
    } else if (OPS.includes(key)) {
      if (operator && !resetNext) compute();
      prev      = parseFloat(current);
      operator  = key;
      expression = current + ' ' + key;
      resetNext  = true;
    } else if (key === '=') {
      if (operator && prev !== null) {
        expression = prev + ' ' + operator + ' ' + current + ' =';
        compute();
        operator = null;
      }
    } else if (key === '.') {
      if (resetNext) { current = '0.'; resetNext = false; }
      else if (!current.includes('.')) current += '.';
    } else {
      if (current === 'Error') { current = key; }
      else if (resetNext || current === '0') { current = key; resetNext = false; }
      else { if (current.length < 13) current += key; }
      if (operator) expression = prev + ' ' + operator + ' ' + current;
    }
    updateDisplay();
  }

  function openUPI() {
    if (!loggedInUser) {
      alert('Please login first.');
      return;
    }

    let amount = parseFloat(current);
    if (isNaN(amount) || amount <= 0) {
      alert('Please enter a valid amount first.');
      return;
    }

    const upiId = String(loggedInUser.upiId || '').trim();
    const payeeName = String(loggedInUser.payeeName || '').trim();

    if (!upiId || !upiId.includes('@')) {
      alert('Invalid UPI ID for this user: ' + upiId);
      return;
    }

    const amtStr = amount.toFixed(2);
    const formatted = parseFloat(amtStr).toLocaleString('en-IN', {
      minimumFractionDigits: 2
    });

    document.getElementById('modalAmount').textContent = '₹' + formatted;
    document.getElementById('upiIdLabel').textContent = upiId;
    document.getElementById('modal').classList.add('open');

    const loading = document.getElementById('qrLoading');
    const qrImg = document.getElementById('qrImg');
    const qrLabel = document.getElementById('qrLabel');

    loading.textContent = 'Generating QR...';
    loading.style.display = 'block';
    qrImg.style.display = 'none';
    qrLabel.style.display = 'none';

    const upiLink =
      'upi://pay' +
      '?pa=' + encodeURIComponent(upiId) +
      '&pn=' + encodeURIComponent(payeeName) +
      '&am=' + encodeURIComponent(amtStr) +
      '&cu=INR';

    if (typeof QRCode === 'undefined' || typeof QRCode.toDataURL !== 'function') {
      loading.textContent = 'QR library failed to load.';
      return;
    }

    try {
      QRCode.toDataURL(upiLink, {
        errorCorrectionLevel: 'M',
        type: 'image/png',
        width: 480,
        margin: 3,
        color: {
          dark: '#111122',
          light: '#ffffff'
        }
      }, function(err, dataUrl) {
        if (err) {
          console.error('QR generation error:', err);
          loading.textContent = 'Error generating QR. Please try again.';
          return;
        }

        qrImg.onload = function() {
          loading.style.display = 'none';
          qrImg.style.display = 'block';
        //   qrLabel.textContent = 'Scan with any UPI app to pay ₹' + formatted;
          qrLabel.style.display = 'block';
        };

        qrImg.src = dataUrl;
      });
    } catch (error) {
      console.error('QR generation exception:', error);
      loading.textContent = 'Error generating QR. Please try again.';
    }
  }

  function closeUPI() {
    document.getElementById('modal').classList.remove('open');
  }

  /* ── LOGIN / ONE ACTIVE USER SESSION ────────────── */

  function showLoggedInState() {
    const loginModal = document.getElementById('loginModal');
    const logoutBtn = document.getElementById('logoutBtn');

    if (loggedInUser) {
      loginModal.classList.add('hidden');
      logoutBtn.classList.add('visible');
    } else {
      loginModal.classList.remove('hidden');
      logoutBtn.classList.remove('visible');
    }
  }

  function loginUser(username, password) {
    const user = USER_DATABASE.find(function(u) {
      return u.username === username && u.password === password;
    });

    if (!user) {
      return false;
    }

    loggedInUser = user;

    // One active login for this browser/origin.
    // A second tab/window will use the same active session.
    localStorage.setItem('upiCalculatorActiveUser', user.username);

    showLoggedInState();
    return true;
  }

  function logoutUser() {
    loggedInUser = null;
    localStorage.removeItem('upiCalculatorActiveUser');

    // Reset calculator after logout.
    current = '0';
    operator = null;
    prev = null;
    resetNext = false;
    expression = '';
    updateDisplay();

    showLoggedInState();
  }

  function restoreSession() {
    const savedUsername = localStorage.getItem('upiCalculatorActiveUser');

    if (!savedUsername) {
      showLoggedInState();
      return;
    }

    const user = USER_DATABASE.find(function(u) {
      return u.username === savedUsername;
    });

    if (user) {
      loggedInUser = user;
    } else {
      localStorage.removeItem('upiCalculatorActiveUser');
    }

    showLoggedInState();
  }

  document.getElementById('loginForm').addEventListener('submit', function(event) {
    event.preventDefault();

    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    const error = document.getElementById('loginError');

    if (loginUser(username, password)) {
      error.textContent = '';
      document.getElementById('loginPassword').value = '';
    } else {
      error.textContent = 'Invalid username or password.';
    }
  });

  // Prevent opening the UPI window unless a user is logged in.
  const originalOpenUPI = openUPI;
  openUPI = function() {
    if (!loggedInUser) {
      showLoggedInState();
      return;
    }
    originalOpenUPI();
  };

  restoreSession();