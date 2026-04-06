import ChatPortal from "@/components/ChatPortal";

export default async function ChatPage({ params }: { params: Promise<{ roomId: string }> }) {
  const resolvedParams = await params;
  return <ChatPortal roomId={resolvedParams.roomId} />;
}
