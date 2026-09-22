import DeleteMediaButton from '@/components/admin/delete-media-button';

export default function DeletePodcastButton({ id, redirectTo }: { id: string; redirectTo?: string }) {
  return <DeleteMediaButton id={id} kind='podcasts' label='episode' redirectTo={redirectTo} />;
}
