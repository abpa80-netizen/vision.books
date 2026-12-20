import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auth, app } from '../lib/firebase';

const storage = getStorage(app);
const ADMIN_EMAIL = 'barkissac80@gmail.com';

export async function uploadAdminFile(file: File, folder: 'images' | 'documents'): Promise<string> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || user.email?.toLowerCase() !== ADMIN_EMAIL) {
    throw new Error('Connectez-vous avec le compte administrateur et vérifiez son adresse e-mail avant de téléverser un fichier.');
  }

  const isImage = folder === 'images';
  const allowedTypes = isImage
    ? ['image/jpeg', 'image/png', 'image/webp']
    : ['application/pdf', 'audio/mpeg', 'audio/mp3', 'application/epub+zip', 'application/zip',
       'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];

  if (!allowedTypes.includes(file.type)) {
    throw new Error(isImage
      ? 'Format refusé. Utilisez JPG, PNG ou WebP.'
      : 'Format refusé. Utilisez PDF, MP3, EPUB, ZIP ou DOCX.');
  }

  const maxBytes = isImage ? 25 * 1024 * 1024 : 100 * 1024 * 1024;
  if (file.size <= 0 || file.size > maxBytes) {
    throw new Error(isImage ? 'L’image doit faire moins de 25 Mo.' : 'Le fichier doit faire moins de 100 Mo.');
  }

  const safeName = file.name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]/g, '-').slice(-100) || 'upload';
  const objectPath = `public-assets/${folder}/${user.uid}/${Date.now()}-${safeName}`;
  const fileRef = ref(storage, objectPath);
  await uploadBytes(fileRef, file, {
    contentType: file.type,
    customMetadata: { uploadedBy: user.uid, originalName: safeName },
  });
  return getDownloadURL(fileRef);
}
