import { HomeView } from "@/components/home-view";

export const revalidate = 60;

export const metadata = {
  title: "DevRel — rogerthat.dev",
};

export default function DevRelHome() {
  return <HomeView active="rel" tag="devrel" heading="DevRel Writing" />;
}
