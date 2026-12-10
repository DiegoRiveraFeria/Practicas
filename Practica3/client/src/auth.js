import {
  loginRequest,
  logoutRequest,
  meRequest,
  recoverQuestionRequest,
  recoverVerifyRequest,
  recoverResetRequest
} from './api.js';
import { getToken, setToken, clearToken } from './session.js';

export function initAuth({ modal, onAuthenticated } = {}) {
  const authWrapperEl = document.querySelector('.auth-wrapper');
  const dashboardEl = document.querySelector('#view-dashboard');
  const welcomeUserNameEl = document.querySelector('#welcome-user-name');
  const welcomeUserRoleEl = document.querySelector('#welcome-user-role');
  const welcomeUserEmailEl = document.querySelector('#welcome-user-email');

  const tabsEl = document.querySelector('#main-tabs');
  const tabEls = document.querySelectorAll('.tab');
  const viewEls = document.querySelectorAll('.view');
  const formEl = document.querySelector('#login-form');
  const loginBtnEl = document.querySelector('#login-btn');
  const passwordEl = document.querySelector('#login-password');
  const toggleBtnEl = document.querySelector('#toggle-password');
  const logoutBtnEl = document.querySelector('#logout-btn');

  // Elementos de recuperación de contraseña (US-07)
  const forgotLinkEl = document.querySelector('#forgot-link');
  const recoverCancelEl = document.querySelector('#recover-cancel');
  const recoverSubtitleEl = document.querySelector('#recover-subtitle');
  const recoverEmailFormEl = document.querySelector('#recover-email-form');
  const recoverAnswerFormEl = document.querySelector('#recover-answer-form');
  const recoverResetFormEl = document.querySelector('#recover-reset-form');
  const recoverQuestionEl = document.querySelector('#recover-question');

  

  let recoverEmail = '';
  let resetToken = '';

  const showView = (id) => {
    viewEls.forEach((view) => {
      view.hidden = view.id !== id;
    });
  };

function showAuthenticated(user) {
    authWrapperEl.hidden = true;
    dashboardEl.hidden = false;
    welcomeUserNameEl.textContent = `Hola, ${user.nombre}`;
    welcomeUserEmailEl.textContent = user.correo;

    if (welcomeUserRoleEl) {
      const isAdmin = user.rol === 'admin';
      welcomeUserRoleEl.textContent = isAdmin ? 'Rol: Administrador' : 'Rol: Usuario';
      welcomeUserRoleEl.classList.toggle('is-admin', isAdmin);
    }

    if (typeof onAuthenticated === 'function') {
      onAuthenticated(user);
    }
  }

  function showLoggedOut() {
    dashboardEl.hidden = true;
    authWrapperEl.hidden = false;
    tabsEl.hidden = false;
    tabEls.forEach((tab) => tab.classList.toggle('active', tab.dataset.view === 'login-view'));
    showView('login-view');
  }

  function renderErrors(form, errors = {}) {
    form.querySelectorAll('.field-error').forEach((span) => {
      const message = errors[span.dataset.errorFor] || '';
      span.textContent = message;
      form.elements[span.dataset.errorFor]?.classList.toggle('input-error', Boolean(message));
    });
  }

  function hidePassword() {
    passwordEl.type = 'password';
    toggleBtnEl.textContent = 'Mostrar';
    toggleBtnEl.setAttribute('aria-pressed', 'false');
  }

  function resetRecoveryFlow() {
    recoverEmail = '';
    resetToken = '';
    [recoverEmailFormEl, recoverAnswerFormEl, recoverResetFormEl].forEach((form) => {
      form.reset();
      renderErrors(form);
    });
    recoverSubtitleEl.textContent = 'Ingresa tu correo para buscar tu pregunta secreta';
    recoverEmailFormEl.hidden = false;
    recoverAnswerFormEl.hidden = true;
    recoverResetFormEl.hidden = true;
  }

  toggleBtnEl.addEventListener('click', () => {
    const show = passwordEl.type === 'password';
    passwordEl.type = show ? 'text' : 'password';
    toggleBtnEl.textContent = show ? 'Ocultar' : 'Mostrar';
    toggleBtnEl.setAttribute('aria-pressed', String(show));
  });

  // US-06: Inicio de sesión
  formEl.addEventListener('submit', async (event) => {
    event.preventDefault();
    const identificador = formEl.elements.identificador.value.trim();
    const password = formEl.elements.password.value;

    const errors = {};
    if (!identificador) errors.identificador = 'Escribe tu correo electrónico.';
    if (!password) errors.password = 'Escribe tu contraseña.';
    renderErrors(formEl, errors);
    if (Object.keys(errors).length > 0) return;

    loginBtnEl.disabled = true;
    loginBtnEl.textContent = 'Entrando...';
    try {
      const { token, user } = await loginRequest({ identificador, password });
      setToken(token);
      formEl.reset();
      hidePassword();
      showAuthenticated(user);
    } catch (error) {
      passwordEl.value = '';
      modal.open({ title: 'No se pudo iniciar sesión', message: error.message, variant: 'error' });
    } finally {
      loginBtnEl.disabled = false;
      loginBtnEl.textContent = 'Entrar';
    }
  });

  // US-08: Cierre de sesión
  logoutBtnEl.addEventListener('click', async () => {
    try {
      await logoutRequest();
    } catch {
      // Aunque el servidor no responda, la sesión del cliente se limpia igual
    }
    clearToken();
    showLoggedOut();
  });

  // US-07: Abrir y cancelar recuperación de contraseña
  forgotLinkEl.addEventListener('click', () => {
    tabsEl.hidden = true;
    resetRecoveryFlow();
    showView('recover-view');
  });

  recoverCancelEl.addEventListener('click', () => {
    resetRecoveryFlow();
    showLoggedOut();
  });

  // US-07, Paso 1: Consultar pregunta secreta
  recoverEmailFormEl.addEventListener('submit', async (event) => {
    event.preventDefault();
    const identificador = recoverEmailFormEl.elements.identificador.value.trim();

    const errors = {};
    if (!identificador) errors.identificador = 'Escribe tu correo electrónico.';
    renderErrors(recoverEmailFormEl, errors);
    if (Object.keys(errors).length > 0) return;

    const submitBtn = recoverEmailFormEl.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Buscando...';
    try {
      const { preguntaSecreta } = await recoverQuestionRequest(identificador);
      recoverEmail = identificador;
      recoverQuestionEl.textContent = preguntaSecreta;
      recoverSubtitleEl.textContent = 'Responde tu pregunta secreta';
      recoverEmailFormEl.hidden = true;
      recoverAnswerFormEl.hidden = false;
    } catch (error) {
      modal.open({ title: 'No se encontró la cuenta', message: error.message, variant: 'error' });
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Continuar';
    }
  });

  // US-07, Paso 2: Verificar respuesta secreta
  recoverAnswerFormEl.addEventListener('submit', async (event) => {
    event.preventDefault();
    const respuestaSecreta = recoverAnswerFormEl.elements.respuestaSecreta.value;

    const errors = {};
    if (!respuestaSecreta.trim()) errors.respuestaSecreta = 'Escribe tu respuesta secreta.';
    renderErrors(recoverAnswerFormEl, errors);
    if (Object.keys(errors).length > 0) return;

    const submitBtn = recoverAnswerFormEl.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Verificando...';
    try {
      const data = await recoverVerifyRequest({ identificador: recoverEmail, respuestaSecreta });
      resetToken = data.resetToken;
      recoverSubtitleEl.textContent = 'Define tu nueva contraseña';
      recoverAnswerFormEl.hidden = true;
      recoverResetFormEl.hidden = false;
    } catch (error) {
      recoverAnswerFormEl.elements.respuestaSecreta.value = '';
      modal.open({ title: 'Respuesta incorrecta', message: error.message, variant: 'error' });
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Verificar respuesta';
    }
  });

  // US-07, Paso 3: Guardar nueva contraseña
  recoverResetFormEl.addEventListener('submit', async (event) => {
    event.preventDefault();
    const password = recoverResetFormEl.elements.password.value;
    const confirm = recoverResetFormEl.elements.confirm.value;

    const errors = {};
    if (password.length < 8) errors.password = 'La contraseña debe tener al menos 8 caracteres.';
    if (password !== confirm) errors.confirm = 'Las contraseñas no coinciden.';
    renderErrors(recoverResetFormEl, errors);
    if (Object.keys(errors).length > 0) return;

    const submitBtn = recoverResetFormEl.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Guardando...';
    try {
      const res = await recoverResetRequest({ resetToken, password });
      resetRecoveryFlow();
      showLoggedOut();
      modal.open({ title: 'Contraseña actualizada', message: res.message, variant: 'success' });
    } catch (error) {
      modal.open({ title: 'Error al restablecer', message: error.message, variant: 'error' });
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Guardar contraseña';
    }
  });

  // US-08: Restaurar sesión al recargar la página
  (async () => {
    if (!getToken()) return;
    try {
      showAuthenticated(await meRequest());
    } catch (error) {
      if (error.status === 401) clearToken();
    }
  })();
}