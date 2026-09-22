import DeleteMediaButton from '@/components/admin/delete-media-button';

export default function DeleteSermonButton({ id, redirectTo }: { id: string; redirectTo?: string }) {
  return <DeleteMediaButton id={id} kind='sermons' label='sermon' redirectTo={redirectTo} />;
}
