import SharePage from "./SharePage";

export function generateStaticParams() {
  return [{ invitationId: "demo" }];
}

export default function Page() {
  return <SharePage />;
}
