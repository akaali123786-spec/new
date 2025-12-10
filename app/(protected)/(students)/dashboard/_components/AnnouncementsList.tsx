"use client";

import React from 'react';
import { EmailClientCard } from '@/components/ui/email-client-card';
import { Send, Trash } from 'lucide-react';

const standardEmojis = ['❤️', '👍', '🎉', '🔥'];

interface AnnouncementsListProps {
  announcements: any[];
}

export function AnnouncementsList({ announcements: initialAnnouncements }: AnnouncementsListProps) {
  // Map server data to UI state for interactivity
  const [announcements, setAnnouncements] = React.useState(
    initialAnnouncements.map((announcement) => ({
      ...announcement,
      // Ensure reactions map exists and handle potential nulls from DB
      reactions: standardEmojis.map((emoji) => ({
        emoji,
        count: announcement.reactions ? (announcement.reactions[emoji] || 0) : 0,
      })),
      selectedEmoji: null as string | null,
    }))
  );

  const handleReaction = (announcementId: string, emoji: string) => {
    setAnnouncements((prev) =>
      prev.map((announcement) => {
        if (announcement.id === announcementId) {
          const newSelectedEmoji = announcement.selectedEmoji === emoji ? null : emoji;
          
          return {
            ...announcement,
            selectedEmoji: newSelectedEmoji,
            reactions: announcement.reactions.map((reaction: { emoji: string; count: number }) =>
              reaction.emoji === emoji
                ? { ...reaction, count: reaction.count + (newSelectedEmoji ? 1 : -1) }
                : reaction
            ),
          };
        }
        return announcement;
      })
    );
    // In a real app, you would call a Server Action here to persist the reaction
  };

  const handleAction = (index: number) => {
    console.log(`Action clicked index: ${index}`);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {announcements.map((announcement) => (
        <EmailClientCard
          key={announcement.id}
          avatarSrc={announcement.avatarUrl || ''}
          avatarFallback={announcement.senderName.charAt(0).toUpperCase()}
          senderName={announcement.senderName}
          senderEmail={announcement.senderEmail}
          timestamp={new Date(announcement.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          message={announcement.message}
          reactions={announcement.reactions}
          selectedEmoji={announcement.selectedEmoji}
          onReactionClick={(emoji) => handleReaction(announcement.id, emoji)}
          onActionClick={handleAction}
          actions={[
            <Send key="send" className="w-4 h-4" />,
            <Trash key="trash" className="w-4 h-4" />,
          ]}
        />
      ))}
    </div>
  );
}

