import AdminEdit from "../../[entity]/[id]/page";

// Edit page for an image record (reuses the generic editor).
export default async function ImageEdit({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  return AdminEdit({ params: Promise.resolve({ entity: "images", id }), searchParams });
}
