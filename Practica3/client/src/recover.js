import { recoverQuestionRequest, recoverVerifyRequest, recoverResetRequest } from './api.js';

export function initRecover({ modal }) {
  const tabsEl = document.querySelector('#main-tabs');
  const viewEls = document.querySelectorAll('.view');
  const subtitleEl = document.querySelector('#recover-subtitle');
  const questionEl = document.querySelector('#recover-question');
  const forms = {
    email: document.querySelector('#recover-email-form'),
    answer: document.querySelector('#recover-answer-form'),
    reset: document.querySelector('#recover-reset-form')
  };
  const subtitles = {
    email: 'Escribe el correo de tu cuenta',
    answer: 'Responde tu pregunta secreta',
    reset: 'Define tu nueva contraseña'
  };

  // Estado del flujo: solo en memoria, nunca en almacenamiento
  let identificador = '';
  let resetToken = '';

  const showView = (id) => viewEls.forEach((view) => { view.hidden = view.id !== id; });

  function showStep(step) {
    Object.entries(forms).forEach(([name, form]) => { form.hidden = name !== step; });
    subtitleEl.textContent = subtitles[step];
    forms[step].querySelector('input').focus();
  }

  function renderErrors(form, errors = {}) {
    form.querySelectorAll('.field-error').forEach((span) => {
      const message = errors[span.dataset.errorFor] || '';
      span.textContent = message;
      form.elements[span.dataset.errorFor].classList.toggle('input-error', Boolean(message));
    });
  }

  function resetFlow() {
    identificador = '';
    resetToken = '';
    questionEl.textContent = '';
    Object.values(forms).forEach((form) => {
      form.reset();
      renderErrors(form);
    });
  }

  function open() {
    resetFlow();
    tabsEl.hidden = true;
    showView('recover-view');
    showStep('email');
  }

  function close() {
    resetFlow();
    tabsEl.hidden = false;
    showView('login-view');
  }

  // Deshabilita el botón mientras viaja la petición para evitar envíos duplicados
  async function submitting(form, label, task) {
    const button = form.querySelector('button[type="submit"]');
    const original = button.textContent;
    button.disabled = true;
    button.textContent = label;
    try {
      await task();
    } finally {
      button.disabled = false;
      button.textContent = original;
    }
  }

  const showError = (title, error) =>
    modal.open({ title, message: error.message, variant: 'error' });

  // Paso 1: correo -> pregunta secreta
  forms.email.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = forms.email.elements.identificador.value.trim().toLowerCase();
    if (!value) {
      renderErrors(forms.email, { identificador: 'Escribe tu correo electrónico.' });
      return;
    }
    renderErrors(forms.email);

    submitting(forms.email, 'Buscando...', async () => {
      try {
        const { preguntaSecreta } = await recoverQuestionRequest(value);
        identificador = value;
        questionEl.textContent = preguntaSecreta; // textContent: nunca se interpreta como HTML
        showStep('answer');
      } catch (error) {
        showError('No se pudo continuar', error);
      }
    });
  });

  // Paso 2: respuesta -> permiso temporal
  forms.answer.addEventListener('submit', (event) => {
    event.preventDefault();
    const respuesta = forms.answer.elements.respuestaSecreta.value;
    if (!respuesta.trim()) {
      renderErrors(forms.answer, { respuestaSecreta: 'Escribe tu respuesta secreta.' });
      return;
    }
    renderErrors(forms.answer);

    submitting(forms.answer, 'Verificando...', async () => {
      try {
        const data = await recoverVerifyRequest(identificador, respuesta);
        resetToken = data.resetToken;
        forms.answer.reset();
        showStep('reset');
      } catch (error) {
        forms.answer.elements.respuestaSecreta.value = '';
        showError('Respuesta incorrecta', error);
      }
    });
  });

  // Paso 3: nueva contraseña
  forms.reset.addEventListener('submit', (event) => {
    event.preventDefault();
    const password = forms.reset.elements.password.value;
    const confirm = forms.reset.elements.confirm.value;

    const errors = {};
    if (!password) errors.password = 'La contraseña es obligatoria.';
    else if (password.length < 8) errors.password = 'La contraseña debe tener al menos 8 caracteres.';
    if (!errors.password && confirm !== password) errors.confirm = 'Las contraseñas no coinciden.';
    renderErrors(forms.reset, errors);
    if (Object.keys(errors).length > 0) return;

    submitting(forms.reset, 'Guardando...', async () => {
      try {
        const response = await recoverResetRequest(resetToken, password);
        close();
        modal.open({ title: 'Contraseña actualizada', message: response.message, variant: 'success' });
      } catch (error) {
        showError('No se pudo cambiar la contraseña', error);
        if (error.status === 401) open(); // el permiso expiró: se reinicia el flujo
      }
    });
  });

  document.querySelector('#forgot-link').addEventListener('click', open);
  document.querySelector('#recover-cancel').addEventListener('click', close);
}