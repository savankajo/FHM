import DeleteMediaButton from '@/components/admin/delete-media-button';

export default function DeleteArticleButton({ id, redirectTo }: { id: string; redirectTo?: string }) {
  return <DeleteMediaButton id={id} kind='articles' label='article' redirectTo={redirectTo} />;
}
