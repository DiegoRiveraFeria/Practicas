export function validateRegisterForm({ nombre, correo, password, preguntaSecreta, respuestaSecreta }) {
  const errors = {};
  const data = {
    nombre: nombre.trim(),
    correo: correo.trim().toLowerCase(),
    password,
    preguntaSecreta: preguntaSecreta.trim(),
    respuestaSecreta: respuestaSecreta.trim()
  };

  if (!data.nombre) errors.nombre = 'El nombre es obligatorio.';

  if (!data.correo) {
    errors.correo = 'El correo electrónico es obligatorio.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.correo)) {
    errors.correo = 'Escribe un correo electrónico con formato válido.';
  }

  if (!password) {
    errors.password = 'La contraseña es obligatoria.';
  } else if (password.length < 8) {
    errors.password = 'La contraseña debe tener al menos 8 caracteres.';
  }

  if (!data.preguntaSecreta) errors.preguntaSecreta = 'La pregunta secreta es obligatoria.';
  if (!data.respuestaSecreta) errors.respuestaSecreta = 'La respuesta secreta es obligatoria.';

  return { isValid: Object.keys(errors).length === 0, errors, sanitizedData: data };
}
