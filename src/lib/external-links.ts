import { Linking } from 'react-native';

import { showAlert } from '@/lib/alert';
import { getMexicanPhoneNumber } from '@/lib/public-content';

export async function openExternalUrl(value: string): Promise<void> {
  if (!/^https?:\/\//i.test(value)) {
    showAlert('Enlace no disponible', 'La publicación no incluye un enlace web válido.');
    return;
  }

  try {
    await Linking.openURL(value);
  } catch (error) {
    console.error('Could not open external URL:', error);
    showAlert('No se pudo abrir el enlace', 'Inténtalo de nuevo o copia el enlace para abrirlo.');
  }
}

export async function openPhoneCall(value: string): Promise<void> {
  const phoneNumber = getMexicanPhoneNumber(value);
  if (!phoneNumber) {
    showAlert('Teléfono no disponible', 'El negocio no publicó un número telefónico válido.');
    return;
  }

  try {
    await Linking.openURL(`tel:+${phoneNumber}`);
  } catch (error) {
    console.error('Could not start phone call:', error);
    showAlert('No se pudo iniciar la llamada', 'Revisa que tu dispositivo pueda realizar llamadas.');
  }
}

export async function openWhatsApp(value: string): Promise<void> {
  const phoneNumber = getMexicanPhoneNumber(value);
  if (!phoneNumber) {
    showAlert('WhatsApp no disponible', 'El negocio no publicó un número de WhatsApp válido.');
    return;
  }

  try {
    await Linking.openURL(`https://wa.me/${phoneNumber}`);
  } catch (error) {
    console.error('Could not open WhatsApp:', error);
    showAlert('No se pudo abrir WhatsApp', 'Revisa que el enlace esté disponible en tu dispositivo.');
  }
}
