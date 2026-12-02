import { apiRequest } from './apiClient';

export const enviarMensajeContacto = async ({ nombre, correo, asunto, mensaje }) => {
  try {
    return await apiRequest(
      '/api/v1/contact-messages',
      {
        method: 'POST',
        body: JSON.stringify({ nombre, correo, asunto, mensaje }),
      },
      { auth: 'optional' }
    );
  } catch (error) {
    if (error?.status === 429) {
      const rateLimitError = new Error('Ya enviaste varios mensajes, intenta más tarde');
      rateLimitError.status = 429;
      throw rateLimitError;
    }
    throw error;
  }
};
