// App Huerta - Form Validators

export const validators = {
  required(value, fieldName = 'Este campo') {
    if (value === null || value === undefined || String(value).trim() === '') {
      return `${fieldName} es obligatorio`;
    }
    return null;
  },

  email(value) {
    if (!value) return null;
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!re.test(value)) return 'Ingresá un correo electrónico válido';
    return null;
  },

  minLength(value, min, fieldName = 'Este campo') {
    if (!value) return null;
    if (String(value).length < min) return `${fieldName} debe tener al menos ${min} caracteres`;
    return null;
  },

  maxLength(value, max, fieldName = 'Este campo') {
    if (!value) return null;
    if (String(value).length > max) return `${fieldName} no puede exceder ${max} caracteres`;
    return null;
  },

  match(value, compareValue, message = 'Los valores no coinciden') {
    if (value !== compareValue) return message;
    return null;
  },

  phone(value) {
    if (!value) return null;
    const re = /^[\d\s\-\+()]{7,20}$/;
    if (!re.test(value)) return 'Ingresá un teléfono válido';
    return null;
  },

  numeric(value, fieldName = 'Este campo') {
    if (value === '' || value === null || value === undefined) return null;
    if (isNaN(Number(value))) return `${fieldName} debe ser un número`;
    return null;
  },

  min(value, min, fieldName = 'Este campo') {
    if (value === '' || value === null) return null;
    if (Number(value) < min) return `${fieldName} debe ser al menos ${min}`;
    return null;
  },

  max(value, max, fieldName = 'Este campo') {
    if (value === '' || value === null) return null;
    if (Number(value) > max) return `${fieldName} no puede ser mayor a ${max}`;
    return null;
  },

  /** Validate an object of fields with rules and return errors object */
  validate(data, rules) {
    const errors = {};
    for (const [field, fieldRules] of Object.entries(rules)) {
      for (const rule of fieldRules) {
        const error = rule(data[field]);
        if (error) {
          errors[field] = error;
          break;
        }
      }
    }
    return {
      errors,
      isValid: Object.keys(errors).length === 0
    };
  }
};
