// 1. Install dependencies:
// npm install framer-motion lucide-react

"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { MapPin } from "lucide-react";
import { cn } from "@/lib/utils"; // Your shadcn/ui utility for merging classes

// Define the types for the component props for type-safety and clarity
export interface ArticleCardProps extends React.HTMLAttributes<HTMLDivElement> {
  tag: string;
  date: {
    month: string;
    day: number;
  };
  title: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  location: {
    city: string;
    country: string;
  };
}

const ArticleCard = React.forwardRef<HTMLDivElement, ArticleCardProps>(
  (
    {
      className,
      tag,
      date,
      title,
      description,
      imageUrl,
      imageAlt,
      location,
      ...props
    },
    ref
  ) => {
    // Animation variants for Framer Motion
    const cardVariants = {
      initial: { opacity: 0, y: 20 },
      animate: { opacity: 1, y: 0 },
      hover: { y: -5, scale: 1.02, boxShadow: "0 25px 50px -12px rgb(0 0 0 / 0.15)" },
    };

    const imageVariants = {
      hover: { scale: 1.1 },
    };
    
    return (
      <motion.div
        ref={ref}
        className={cn(
          "w-full max-w-[280px] overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm not-prose",
          className
        )}
        variants={cardVariants}
        initial="initial"
        animate="animate"
        whileHover="hover"
        transition={{ duration: 0.3, ease: "easeInOut" }}
      >
        <div className="p-4">
          {/* Header section with tag and date */}
          <header className="mb-3 flex items-center justify-between">
            <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-secondary-foreground">
              {tag}
            </span>
            <div className="flex items-center text-[10px] font-semibold">
              <span className="rounded-l-md bg-secondary px-2 py-1 text-secondary-foreground">
                {date?.month?.toUpperCase() || 'N/A'}
              </span>
              <span className="rounded-r-md bg-primary px-2 py-1 text-primary-foreground">
                {date?.day ?? '--'}
              </span>
            </div>
          </header>

          {/* Main content section */}
          <main className="space-y-1.5">
            <h3 className="text-lg font-bold tracking-tight">{title}</h3>
            <p className="text-xs text-muted-foreground line-clamp-2">{description}</p>
          </main>
        </div>

        {/* Image section with location overlay */}
        <div className="relative mt-2 aspect-[16/10] overflow-hidden rounded-b-xl rounded-t-none">
          <motion.img
            src={imageUrl}
            alt={imageAlt}
            className="h-full w-full object-cover"
            variants={imageVariants}
            transition={{ duration: 0.4, ease: "easeOut" }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
          <div className="absolute bottom-0 left-0 flex items-center gap-1.5 p-3 text-white">
            <MapPin className="h-3 w-3" />
            <div>
              <p className="text-xs font-semibold">{location.city}</p>
              <p className="text-[10px]">{location.country}</p>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }
);
ArticleCard.displayName = "ArticleCard";

export { ArticleCard };