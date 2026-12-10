import './styles.css';
import { validateRegisterForm } from './validator.js';
import { createUserRequest, getUsersRequest, getUserRequest } from './api.js';
import { createModalController } from './modal.js';
import { initAuth } from './auth.js';
import { getToken } from './session.js';

const USERS_API_URL = 'http://localhost:3001/users';

const formEl = document.querySelector('#register-form');
const submitBtnEl = document.querySelector('#submit-btn');

const modal = createModalController({
  backdropEl: document.querySelector('#feedback-modal'),
  cardEl: document.querySelector('#modal-card'),
  titleEl: document.querySelector('#modal-title'),
  messageEl: document.querySelector('#modal-message'),
  closeBtnEl: document.querySelector('#modal-close-btn')
});

async function mutateUserRequest(url, options = {}) {
  const token = getToken();
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Ocurrió un error en la solicitud.');
  }
  return data;
}

function initDashboard({ modal }) {
  const tbodyEl = document.querySelector('#users-table-body');
  const emptyStateEl = document.querySelector('#empty-state');
  const searchInputEl = document.querySelector('#user-search-input');
  const openCreateBtn = document.querySelector('#btn-open-create-modal');

  const userModalEl = document.querySelector('#user-form-modal');
  const userModalTitleEl = document.querySelector('#user-modal-title');
  const closeModalBtn = document.querySelector('#close-user-modal');
  const cancelModalBtn = document.querySelector('#cancel-user-modal');
  const dashFormEl = document.querySelector('#dashboard-user-form');
  const dashRolFieldEl = document.querySelector('#dash-rol-field');
  const editIdEl = document.querySelector('#edit-user-id');
  const passHintEl = document.querySelector('#dash-pass-hint');
  const ansHintEl = document.querySelector('#dash-ans-hint');
  const dashSubmitBtnEl = document.querySelector('#dash-submit-btn');

  let allUsers = [];
  let currentUser = null;

  async function showDetail(id) {
    try {
      const user = await getUserRequest(id);
      const rolLabel = user.rol === 'admin' ? 'Administrador' : 'Usuario';
      modal.open({
        title: user.nombre,
        message: `ID: ${user.id}\nCorreo: ${user.correo}\nRol: ${rolLabel}\nPregunta secreta: ${user.preguntaSecreta}`
      });
    } catch (error) {
      modal.open({ title: 'Error', message: error.message, variant: 'error' });
    }
  }

  function renderTable(users) {
    tbodyEl.innerHTML = '';
    emptyStateEl.hidden = users.length > 0;

    const isAdmin = currentUser?.rol === 'admin';

    users.forEach((user) => {
      const tr = document.createElement('tr');
      const isSelf = String(currentUser?.id) === String(user.id);

      const tdNombre = document.createElement('td');
      tdNombre.textContent = user.nombre;

      const tdCorreo = document.createElement('td');
      tdCorreo.textContent = user.correo;

      const tdRol = document.createElement('td');
      const badge = document.createElement('span');
      badge.className = `role-badge ${user.rol === 'admin' ? 'is-admin' : ''}`;
      badge.textContent = user.rol === 'admin' ? 'Administrador' : 'Usuario';
      tdRol.appendChild(badge);

      const tdPregunta = document.createElement('td');
      tdPregunta.textContent = user.preguntaSecreta;

      const tdFecha = document.createElement('td');
      const rawDate = user.updatedAt || user.createdAt;
      tdFecha.textContent = rawDate
        ? new Date(rawDate).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' })
        : '—';

      const tdAcciones = document.createElement('td');
      tdAcciones.className = 'text-right actions-cell';

      const detailBtn = document.createElement('button');
      detailBtn.type = 'button';
      detailBtn.className = 'btn-small';
      detailBtn.textContent = 'Detalle';
      detailBtn.addEventListener('click', () => showDetail(user.id));
      tdAcciones.append(detailBtn);

      if (isAdmin || isSelf) {
        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'btn-small';
        editBtn.textContent = 'Editar';
        editBtn.addEventListener('click', () => openEditModal(user));
        tdAcciones.append(editBtn);
      }

      if (isAdmin && !isSelf) {
        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.className = 'btn-small btn-danger';
        deleteBtn.textContent = 'Eliminar';
        deleteBtn.addEventListener('click', () => handleDelete(user));
        tdAcciones.append(deleteBtn);
      }

      tr.append(tdNombre, tdCorreo, tdRol, tdPregunta, tdFecha, tdAcciones);
      tbodyEl.appendChild(tr);
    });
  }

  function applyFilter() {
    const q = searchInputEl.value.trim().toLowerCase();
    if (!q) {
      renderTable(allUsers);
      return;
    }

    const filtered = allUsers.filter(
      (u) =>
        u.nombre.toLowerCase().includes(q) ||
        u.correo.toLowerCase().includes(q) ||
        String(u.id).toLowerCase().includes(q)
    );
    renderTable(filtered);
  }

  async function loadUsers(user) {
    if (user) currentUser = user;
    const isAdmin = currentUser?.rol === 'admin';
    openCreateBtn.hidden = !isAdmin;

    try {
      const data = await getUsersRequest();
      allUsers = Array.isArray(data) ? data : data.users || [];
      applyFilter();
    } catch (error) {
      modal.open({ title: 'Error al cargar usuarios', message: error.message, variant: 'error' });
    }
  }

  function clearDashErrors() {
    dashFormEl.querySelectorAll('.field-error').forEach((span) => {
      span.textContent = '';
      dashFormEl.elements[span.dataset.errorFor]?.classList.remove('input-error');
    });
  }

  function openCreateModal() {
    dashFormEl.reset();
    clearDashErrors();
    editIdEl.value = '';
    if (dashFormEl.elements.rol) dashFormEl.elements.rol.value = 'usuario';
    if (dashRolFieldEl) dashRolFieldEl.hidden = currentUser?.rol !== 'admin';
    userModalTitleEl.textContent = 'Nuevo usuario';
    passHintEl.textContent = '(obligatoria, mínimo 8 caracteres)';
    ansHintEl.textContent = '(obligatoria)';
    dashSubmitBtnEl.textContent = 'Crear usuario';
    userModalEl.hidden = false;
  }

  function openEditModal(user) {
    dashFormEl.reset();
    clearDashErrors();
    editIdEl.value = user.id;
    dashFormEl.elements.name.value = user.nombre;
    dashFormEl.elements.email.value = user.correo;
    if (dashFormEl.elements.rol) {
      dashFormEl.elements.rol.value = user.rol === 'admin' ? 'admin' : 'usuario';
    }
    if (dashRolFieldEl) dashRolFieldEl.hidden = currentUser?.rol !== 'admin';

    dashFormEl.elements.secretQuestion.value = user.preguntaSecreta || '';

    userModalTitleEl.textContent = 'Editar usuario';
    passHintEl.textContent = '(déjalo vacío para conservar la actual)';
    ansHintEl.textContent = '(opcional al editar)';
    dashSubmitBtnEl.textContent = 'Guardar cambios';
    userModalEl.hidden = false;
  }

  function closeUserModal() {
    userModalEl.hidden = true;
    dashFormEl.reset();
  }

  dashFormEl.querySelectorAll('.btn-toggle-pass').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.target);
      if (input) input.type = input.type === 'password' ? 'text' : 'password';
    });
  });

dashFormEl.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearDashErrors();

    const isEditing = Boolean(editIdEl.value);
    const payload = {
      nombre: dashFormEl.elements.name.value.trim(),
      correo: dashFormEl.elements.email.value.trim(),
      rol: dashFormEl.elements.rol ? dashFormEl.elements.rol.value : 'usuario',
      password: dashFormEl.elements.password.value,
      preguntaSecreta: dashFormEl.elements.secretQuestion.value.trim(),
      respuestaSecreta: dashFormEl.elements.secretAnswer.value.trim()
    };

    const errors = {};
    if (!payload.nombre) errors.name = 'El nombre es obligatorio.';
    if (!payload.correo) errors.email = 'El correo es obligatorio.';
    if (!payload.preguntaSecreta) errors.secretQuestion = 'La pregunta secreta es obligatoria.';
    if (!isEditing && payload.password.length < 8) {
      errors.password = 'Mínimo 8 caracteres.';
    } else if (isEditing && payload.password && payload.password.length < 8) {
      errors.password = 'Mínimo 8 caracteres.';
    }
    if (!isEditing && !payload.respuestaSecreta) {
      errors.secretAnswer = 'La respuesta secreta es obligatoria.';
    } 

    if (Object.keys(errors).length > 0) {
      Object.entries(errors).forEach(([field, msg]) => {
        const span = dashFormEl.querySelector(`[data-error-for="${field}"]`);
        if (span) span.textContent = msg;
        dashFormEl.elements[field]?.classList.add('input-error');
      });
      return;
    }

    dashSubmitBtnEl.disabled = true;
    try {
      if (isEditing) {
        await mutateUserRequest(`${USERS_API_URL}/${encodeURIComponent(editIdEl.value)}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        closeUserModal();
        await loadUsers();
        modal.open({ title: 'Actualizado', message: 'Usuario actualizado correctamente.', variant: 'success' });
      } else {
        await createUserRequest(payload);
        closeUserModal();
        await loadUsers();
        modal.open({ title: 'Registrado', message: 'Usuario creado correctamente.', variant: 'success' });
      }
    } catch (error) {
      modal.open({ title: 'Error', message: error.message, variant: 'error' });
    } finally {
      dashSubmitBtnEl.disabled = false;
    }
  });

  async function handleDelete(user) {
    const confirmed = window.confirm(`¿Seguro que deseas eliminar a ${user.nombre} (${user.correo})?`);
    if (!confirmed) return;

    try {
      await mutateUserRequest(`${USERS_API_URL}/${encodeURIComponent(user.id)}`, { method: 'DELETE' });
      await loadUsers();
      modal.open({ title: 'Eliminado', message: 'El usuario fue eliminado.', variant: 'success' });
    } catch (error) {
      modal.open({ title: 'No se pudo eliminar', message: error.message, variant: 'error' });
    }
  }

  searchInputEl.addEventListener('input', applyFilter);
  openCreateBtn.addEventListener('click', openCreateModal);
  closeModalBtn.addEventListener('click', closeUserModal);
  cancelModalBtn.addEventListener('click', closeUserModal);

  return { loadUsers };
}

const dashboard = initDashboard({ modal });
initAuth({
  modal,
  onAuthenticated: (user) => dashboard.loadUsers(user)
});

document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t === tab));
    document.querySelectorAll('.view').forEach((view) => {
      view.hidden = view.id !== tab.dataset.view;
    });
  });
});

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
    const response = await createUserRequest({
      ...sanitizedData,
      rol: rawValues.rol || 'usuario'
    });
    formEl.reset();
    modal.open({ title: 'Registro exitoso', message: response.message, variant: 'success' });
  } catch (error) {
    modal.open({ title: 'No se pudo registrar', message: error.message, variant: 'error' });
  } finally {
    setSubmittingState(false);
  }
});