import { auth } from '../lib/firebase';

const ADMIN_EMAIL = 'barkissac80@gmail.com';

export async function uploadAdminFile(file: File, folder: 'images' | 'documents'): Promise<string> {
  const user = auth.currentUser;
  if (!user || user.email?.toLowerCase() !== ADMIN_EMAIL) {
    throw new Error('Connectez-vous avec le compte administrateur pour téléverser un fichier.');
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

  const idToken = await user.getIdToken();
  const signResponse = await fetch('/api/admin-storage-upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ filename: file.name, contentType: file.type, folder }),
  });
  const signResult = await signResponse.json().catch(() => ({}));
  if (!signResponse.ok || !signResult.uploadUrl || !signResult.publicUrl) {
    throw new Error(signResult.error || 'Impossible de préparer le téléversement Supabase.');
  }

  const uploadResponse = await fetch(signResult.uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': file.type,
      'x-upsert': 'false',
    },
    body: file,
  });
  if (!uploadResponse.ok) {
    const detail = await uploadResponse.text().catch(() => '');
    console.error('[supabase-storage-upload] Upload failed:', uploadResponse.status, detail);
    throw new Error('Le téléversement vers Supabase a échoué. Réessayez.');
  }

  return signResult.publicUrl as string;
}
