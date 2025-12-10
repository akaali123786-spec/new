"use client";

import { useEffect, useState } from "react";
import { getCurrentUser } from "@/features/auth/queries/get-current-user";
import { SCHOOL_NAME } from "@/lib/school_constants";

export function AdminWelcome() {
  const [displayName, setDisplayName] = useState("User");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchUser() {
      try {
        const user = await getCurrentUser();
        if (user) {
          const name = user.firstName && user.lastName 
            ? `${user.firstName} ${user.lastName}`
            : user.email || "User";
          setDisplayName(name);
        }
      } catch (error) {
        console.error("Failed to fetch user:", error);
      } finally {
        setIsLoading(false);
      }
    }
    fetchUser();
  }, []);

  if (isLoading) {
    return (
      <div>
        <h1 className="text-2xl md:text-3xl font-medium tracking-tight text-foreground">Welcome...</h1>
        <p className="text-sm text-muted-foreground mt-1.5">
          Here's what's happening at {SCHOOL_NAME} today.
        </p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl md:text-3xl font-medium tracking-tight text-foreground">Welcome, {displayName}</h1>
      <p className="text-sm text-muted-foreground mt-1.5">
        Here's what's happening at {SCHOOL_NAME} today.
      </p>
    </div>
  );
}

