-- Fichiers importés : bucket privé, rangé par <user_id>/<analysis_id>/<fichier>.
-- Les dépôts passent par le serveur (contrôle du type réel et de la taille).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'analysis-files', 'analysis-files', false, 10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf']
)
on conflict (id) do nothing;

create policy "fichiers d'analyse : lecture par le propriétaire" on storage.objects for select to authenticated
  using (bucket_id = 'analysis-files' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "fichiers d'analyse : suppression par le propriétaire" on storage.objects for delete to authenticated
  using (bucket_id = 'analysis-files' and (storage.foldername(name))[1] = auth.uid()::text);
