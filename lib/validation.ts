// Validation utilities for form fields

export const validators = {
  // Phone number validation - exactly 10 digits, numbers only
  phone: (value: string): string | null => {
    if (!value) return 'Phone number is required';
    const cleaned = value.replace(/\D/g, ''); // Remove non-digits
    if (cleaned.length !== 10) {
      return 'Phone number must be exactly 10 digits';
    }
    return null;
  },

  // Email validation
  email: (value: string): string | null => {
    if (!value) return 'Email is required';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
      return 'Please enter a valid email address';
    }
    return null;
  },

  // Name validation - 2-100 characters, letters, spaces, and common name characters
  name: (value: string): string | null => {
    if (!value) return 'Name is required';
    if (value.length < 2) return 'Name must be at least 2 characters';
    if (value.length > 100) return 'Name must not exceed 100 characters';
    const nameRegex = /^[a-zA-Z\s.'-]+$/;
    if (!nameRegex.test(value)) {
      return 'Name can only contain letters, spaces, and common punctuation';
    }
    return null;
  },

  // Password validation
  password: (value: string): string | null => {
    if (!value) return 'Password is required';
    if (value.length < 6) return 'Password must be at least 6 characters';
    return null;
  },

  // Required field validation
  required: (value: string): string | null => {
    if (!value || value.trim() === '') {
      return 'This field is required';
    }
    return null;
  },

  // Number validation
  number: (value: string): string | null => {
    if (!value) return null; // Optional field
    if (isNaN(Number(value))) {
      return 'Please enter a valid number';
    }
    return null;
  },

  // Positive number validation
  positiveNumber: (value: string): string | null => {
    if (!value) return null;
    const num = Number(value);
    if (isNaN(num) || num <= 0) {
      return 'Please enter a positive number';
    }
    return null;
  },
};

// Format phone number input - only allow digits, max 10
export const formatPhoneInput = (value: string): string => {
  // Remove all non-digit characters
  const cleaned = value.replace(/\D/g, '');
  // Limit to 10 digits
  return cleaned.slice(0, 10);
};

// Format number input - only allow digits
export const formatNumberInput = (value: string): string => {
  return value.replace(/\D/g, '');
};

// Validate form data object
export const validateForm = (
  formData: Record<string, any>,
  rules: Record<string, Array<(value: any) => string | null>>
): Record<string, string> => {
  const errors: Record<string, string> = {};

  Object.keys(rules).forEach((field) => {
    const value = formData[field];
    for (const validator of rules[field]) {
      const error = validator(value);
      if (error) {
        errors[field] = error;
        break; // Stop at first error
      }
    }
  });

  return errors;
};

