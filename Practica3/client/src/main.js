import './styles.css';
import { validateRegisterForm } from './validator.js';
import { createUserRequest, getUsersRequest, getUserRequest } from './api.js';
import { createModalController } from './modal.js';
import { initRecover } from './recover.js';
import { initAuth } from './auth.js';

const formEl = document.querySelector('#register-form');
const submitBtnEl = document.querySelector('#submit-btn');
const searchFormEl = document.querySelector('#search-form');
const searchInputEl = document.querySelector('#search');
const listStatusEl = document.querySelector('#list-status');
const userListEl = document.querySelector('#user-list');

const modal = createModalController({
  backdropEl: document.querySelector('#feedback-modal'),
  cardEl: document.querySelector('#modal-card'),
  titleEl: document.querySelector('#modal-title'),
  messageEl: document.querySelector('#modal-message'),
  closeBtnEl: document.querySelector('#modal-close-btn')
});
initAuth({ modal });
initRecover({ modal });

// ---------- Cambio de vista ----------
document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t === tab));
    document.querySelectorAll('.view').forEach((view) => {
      view.hidden = view.id !== tab.dataset.view;
    });
    if (tab.dataset.view === 'list-view') loadUsers(searchInputEl.value);
  });
});

// ---------- US-02: Registro ----------
function renderFieldErrors(errors = {}) {
  formEl.querySelectorAll('.field-error').forEach((span) => {
    const fieldName = span.dataset.errorFor;
    const message = errors[fieldName] || '';
    span.textContent = message;
    formEl.elements[fieldName].classList.toggle('input-error', Boolean(message));
  });
}

function setSubmittingState(isSubmitting) {
  submitBtnEl.disabled = isSubmitting;
  submitBtnEl.textContent = isSubmitting ? 'Guardando...' : 'Registrar';
}

formEl.addEventListener('submit', async (event) => {
  event.preventDefault();

  const rawValues = Object.fromEntries(new FormData(formEl));
  const { isValid, errors, sanitizedData } = validateRegisterForm(rawValues);
  renderFieldErrors(errors);

  if (!isValid) {
    modal.open({
      title: 'Revisa el formulario',
      message: 'Hay campos que requieren corrección.',
      variant: 'error'
    });
    return;
  }

  setSubmittingState(true);
  try {
    const response = await createUserRequest(sanitizedData);
    formEl.reset();
    modal.open({ title: 'Registro exitoso', message: response.message, variant: 'success' });
  } catch (error) {
    modal.open({ title: 'No se pudo registrar', message: error.message, variant: 'error' });
  } finally {
    setSubmittingState(false);
  }
});

// ---------- US-03: Listado y detalle ----------
async function showDetail(id) {
  try {
    const user = await getUserRequest(id);
    modal.open({
      title: user.nombre,
      message: `ID: ${user.id}\nCorreo: ${user.correo}\nPregunta secreta: ${user.preguntaSecreta}`
    });
  } catch (error) {
    modal.open({ title: 'Error', message: error.message, variant: 'error' });
  }
}

// Se usa textContent para que los datos nunca se interpreten como HTML
function createUserItem(user) {
  const item = document.createElement('li');

  const info = document.createElement('div');
  const name = document.createElement('strong');
  name.textContent = `#${user.id} ${user.nombre}`;
  const email = document.createElement('span');
  email.textContent = user.correo;
  info.append(name, email);

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn-small';
  button.textContent = 'Ver detalle';
  button.addEventListener('click', () => showDetail(user.id));

  item.append(info, button);
  return item;
}

let lastSearch = 0;

async function loadUsers(query = '') {
  const current = ++lastSearch;
  userListEl.replaceChildren();
  listStatusEl.textContent = 'Cargando...';

  try {
    const users = await getUsersRequest(query.trim());
    if (current !== lastSearch) return; // llegó una búsqueda más nueva

    userListEl.replaceChildren(...users.map(createUserItem));
    if (users.length > 0) {
      listStatusEl.textContent = '';
    } else {
      listStatusEl.textContent = query.trim()
        ? 'No hay usuarios que coincidan con la búsqueda.'
        : 'Aún no hay usuarios registrados.';
    }
  } catch (error) {
    if (current === lastSearch) listStatusEl.textContent = error.message;
  }
}

searchFormEl.addEventListener('submit', (event) => {
  event.preventDefault();
  loadUsers(searchInputEl.value);
});
