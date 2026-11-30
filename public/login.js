(function () {
  'use strict';

  window.ChineseLoginReady = new Promise(resolve => {
    async function init() {
      let session = null;

      try {
        session = await ChineseAuth.localSession();
      } catch (e) {
        console.warn('Session unavailable');
      }

      if (session) {
        resolve(session);
        return;
      }

      const screen = document.createElement('div');
      screen.id = 'loginScreen';
      screen.style.cssText = `
        position:fixed;inset:0;z-index:99999;
        background:#f3f1e7;display:flex;
        align-items:center;justify-content:center;
        padding:24px;color:#254b39;
      `;

      screen.innerHTML = `
        <form id="loginForm" style="
          width:100%;max-width:360px;
          background:white;padding:32px;
          border-radius:20px;
          box-shadow:0 12px 40px #00000015;
          text-align:center;">
          <div style="font-size:48px;">学</div>
          <h1>Мой китайский</h1>
          <p>个人学习空间 · Личное пространство</p>
          <input name="email" type="email"
            placeholder="Email" required
            autocomplete="username"
            style="width:100%;padding:12px;margin:8px 0;">
          <input name="password" type="password"
            placeholder="Пароль" required
            autocomplete="current-password"
            style="width:100%;padding:12px;margin:8px 0;">
          <button type="submit" style="
            width:100%;padding:13px;margin-top:12px;
            background:#285943;color:white;
            border:0;border-radius:10px;">
            Войти
          </button>
          <p id="loginError" role="alert"
            style="color:#a33;"></p>
          <small>Защищённый вход · V86.3</small>
        </form>
      `;

      document.body.appendChild(screen);

      screen.querySelector('form').onsubmit =
        async function (e) {
          e.preventDefault();
          const button = this.querySelector('button');
          const error = screen.querySelector('#loginError');

          button.disabled = true;
          button.textContent = 'Подключение…';
          error.textContent = '';

          try {
            const session = await ChineseAuth.login(
              this.elements.email.value.trim(),
              this.elements.password.value
            );

            localStorage.setItem('chinese-offline-user', session.user.id);
            this.elements.password.value = '';
            screen.remove();
            resolve(session);
          } catch (e) {
            error.textContent =
              'Не удалось войти. Проверь данные и интернет.';
            button.disabled = false;
            button.textContent = 'Войти';
          }
        };
    }

    init();
  });
})();
