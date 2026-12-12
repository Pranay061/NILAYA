import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { isFirebaseConfigured, storage } from './firebase';

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadHostelFile({ file, hostelId, folder = 'receipts', isDemo = false }) {
  if (!file) return '';
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('File must be smaller than 8 MB.');
  }

  if (isDemo || !isFirebaseConfigured || !storage) {
    return readFileAsDataUrl(file);
  }

  const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const fileRef = ref(storage, `hostels/${hostelId}/${folder}/${safeName}`);
  await uploadBytes(fileRef, file);
  return getDownloadURL(fileRef);
}
