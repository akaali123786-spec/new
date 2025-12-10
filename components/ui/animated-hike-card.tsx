import * as React from "react";

import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";

// Prop types
export interface Stat {
  icon: React.ReactNode;
  label: string;
}

export interface AnimatedHikeCardProps {
  title: string;
  image?: string | null;
  imageState?: "loading" | "loaded" | "no-image";
  stats: Stat[];
  description: string;
  href: string;
  className?: string;
}

import { Loader2, ImageOff } from "lucide-react";

export const AnimatedHikeCard = React.forwardRef<
  HTMLAnchorElement,
  AnimatedHikeCardProps
>(({ title, image, imageState, stats, description, href, className }, ref) => {
  const renderImageContent = () => {
    if (imageState === "loading") {
      return (
        <div className="flex items-center justify-center h-full bg-muted">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      );
    }
    
    if (imageState === "no-image" || !image) {
      return (
        <div className="flex flex-col items-center justify-center h-full bg-muted text-muted-foreground">
          <ImageOff className="h-8 w-8 mb-2" />
          <span className="text-xs">No image found</span>
        </div>
      );
    }
    
    return (
      <img
        src={image}
        alt={title}
        className="h-full w-full object-cover"
      />
    );
  };

  return (
    <a
      ref={ref}
      href={href}
      className={cn(
        "group relative block w-full max-w-sm cursor-pointer rounded-2xl border bg-card p-6 text-card-foreground shadow-sm transition-all duration-300 ease-in-out hover:-translate-y-1 hover:shadow-lg lg:max-w-md",
        className
      )}
      aria-label={`Learn more about ${title}`}
    >
      <div className="flex flex-col">
        {/* Card Header: Title and Arrow */}
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold tracking-tighter">{title}</h2>
          <ArrowRight className="h-6 w-6 transition-transform duration-300 ease-in-out group-hover:translate-x-1" />
        </div>

        {/* Single Image with Hover Animation */}
        <div className="relative mb-6 h-32 overflow-hidden rounded-lg border-2 border-background shadow-md transition-all duration-300 ease-in-out group-hover:scale-105">
          {renderImageContent()}
        </div>

        {/* Stats Section */}
        <div className="mb-4 flex items-center space-x-4 text-sm text-muted-foreground">
          {stats.map((stat, index) => (
            <div key={index} className="flex items-center space-x-1.5">
              {stat.icon}
              <span>{stat.label}</span>
            </div>
          ))}
        </div>

        {/* Description */}
        <p className="text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
    </a>
  );
});

AnimatedHikeCard.displayName = "AnimatedHikeCard";

