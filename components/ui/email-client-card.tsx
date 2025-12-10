"use client";

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/utils';

// ShadCN UI Primitives (install via CLI)
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';

const cardVariants = cva(
  'w-full rounded-lg border bg-card text-card-foreground shadow-sm flex flex-col transition-colors',
  {
    variants: {
      isExpanded: {
        true: 'h-auto',
        false: 'h-auto', // Placeholder for potential collapsed styles
      },
    },
    defaultVariants: {
      isExpanded: true,
    },
  },
);

export interface ReactionCount {
  emoji: string;
  count: number;
}

export interface EmailClientCardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {
  avatarSrc: string;
  avatarFallback: string;
  senderName: string;
  senderEmail: string;
  timestamp: string;
  message: string;
  actions?: React.ReactNode[];
  reactions?: ReactionCount[];
  selectedEmoji?: string | null;
  onReactionClick?: (reaction: string) => void;
  onActionClick?: (index: number) => void;
}

const EmailClientCard = React.forwardRef<HTMLDivElement, EmailClientCardProps>(
  (
    {
      className,
      avatarSrc,
      avatarFallback,
      senderName,
      senderEmail,
      timestamp,
      message,
      actions = [],
      reactions = [],
      selectedEmoji = null,
      onReactionClick,
      onActionClick,
      isExpanded,
      ...props
    },
    ref,
  ) => {
    const containerVariants = {
      hidden: { opacity: 0, y: 20 },
      visible: {
        opacity: 1,
        y: 0,
        transition: {
          staggerChildren: 0.05,
        },
      },
    };

    const itemVariants = {
      hidden: { opacity: 0, y: 10 },
      visible: { opacity: 1, y: 0 },
    };

    return (
      <motion.div
        ref={ref}
        className={cn(cardVariants({ isExpanded }), className)}
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Card Header */}
        <motion.div
          className="p-2 flex items-center gap-2 border-b"
          variants={itemVariants}
        >
          <div className="flex-grow min-w-0">
            <p className="font-semibold text-xs text-card-foreground">{senderName}</p>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground shrink-0">
            <span className="text-[10px]">{timestamp}</span>
          </div>
        </motion.div>

        {/* Card Body */}
        <motion.div
          className="p-3 text-sm text-foreground/90 leading-relaxed font-medium"
          variants={itemVariants}
        >
          <p className="line-clamp-2">{message}</p>
        </motion.div>

        {/* Card Footer with Reaction Counts */}
        {reactions && reactions.length > 0 && (
          <motion.div
            className="p-2 border-t bg-muted/50"
            variants={itemVariants}
          >
            <div className="flex items-center gap-2 flex-wrap">
              {reactions.map((reaction, index) => {
                const isSelected = selectedEmoji === reaction.emoji;
                return (
                  <motion.button
                    key={index}
                    onClick={() => onReactionClick?.(reaction.emoji)}
                    className={cn(
                      "flex items-center gap-1 px-2 py-1 rounded-md transition-colors text-xs",
                      isSelected
                        ? "bg-primary text-primary-foreground hover:bg-primary/90"
                        : "bg-muted hover:bg-muted/80 text-muted-foreground"
                    )}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <span>{reaction.emoji}</span>
                    <span className={isSelected ? "text-primary-foreground" : "text-muted-foreground"}>
                      {reaction.count || 0}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        )}
      </motion.div>
    );
  },
);

EmailClientCard.displayName = 'EmailClientCard';

export { EmailClientCard, cardVariants };