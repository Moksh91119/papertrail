import DocumentEditor from "@/components/editor/document-editor";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function DocumentPage({ params }: PageProps) {
  const { id } = await params;

  return <DocumentEditor documentId={id} />;
}
