import { AnnouncementsList } from "./AnnouncementsList";

export async function AnnouncementsSection() {

  const dummyAnnouncements = [
    {
    id: "1",
    title: "Announcement 1",
    description: "This is the first announcement",
    createdAt: new Date(),
    updatedAt: new Date(),
    senderName: "John Doe",
    senderEmail: "john.doe@example.com",
    message: "This is the first announcement",
    avatarUrl: "https://i.pravatar.cc/150?img=1",
    reactions: [
    ],
  }
  ]


  const announcementsData = [...dummyAnnouncements]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 3);

  return <AnnouncementsList announcements={announcementsData} />;
}
