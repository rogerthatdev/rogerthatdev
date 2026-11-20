import { HomeView } from "@/components/home-view";

export const revalidate = 60;

export default function Home() {
  return <HomeView active="home" />;
}
