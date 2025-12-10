"use client";

import React, { useEffect, useState } from "react";
import { Award, Settings, Send, Users, Loader2 } from "lucide-react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getBadges } from "@/features/admin/appreciation/queries/get-badges";
import { getAwardedBadges } from "@/features/admin/appreciation/queries/get-awarded-badges";

export default function AppreciationPage() {
  const [stats, setStats] = useState({
    totalBadges: 0,
    activeBadges: 0,
    totalAwarded: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [badges, awarded] = await Promise.all([
          getBadges({ includeInactive: true }),
          getAwardedBadges(),
        ]);
        setStats({
          totalBadges: badges.length,
          activeBadges: badges.filter((b) => b.isActive).length,
          totalAwarded: awarded.length,
        });
      } catch (error) {
        console.error("Error fetching stats:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchStats();
  }, []);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-background border-b px-6 py-4">
        <div className="max-w-[1400px] mx-auto">
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Award className="w-6 h-6 text-amber-500" />
            Appreciation System
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Recognize and reward student achievements with badges
          </p>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto p-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Badge Library
                  </p>
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin mt-2" />
                  ) : (
                    <h3 className="text-2xl font-bold mt-2">
                      {stats.activeBadges}{" "}
                      <span className="text-sm font-normal text-muted-foreground">
                        / {stats.totalBadges} total
                      </span>
                    </h3>
                  )}
                </div>
                <div className="p-2 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
                  <Award className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Badges Awarded (This Year)
                  </p>
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin mt-2" />
                  ) : (
                    <h3 className="text-2xl font-bold mt-2">{stats.totalAwarded}</h3>
                  )}
                </div>
                <div className="p-2 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg">
                  <Send className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Active Badges
                  </p>
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin mt-2" />
                  ) : (
                    <h3 className="text-2xl font-bold mt-2">{stats.activeBadges}</h3>
                  )}
                </div>
                <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <Settings className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-2 gap-6">
          <Link href="/admin/appreciation/award">
            <Card className="hover:border-amber-300 hover:shadow-md transition-all cursor-pointer h-full">
              <CardHeader>
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-100 to-amber-200 dark:from-amber-900/30 dark:to-amber-800/30 flex items-center justify-center mb-4">
                  <Send className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                </div>
                <CardTitle>Award a Badge</CardTitle>
                <CardDescription>
                  Recognize a student&apos;s achievement by awarding them a badge with a
                  personalized note.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full bg-amber-600 hover:bg-amber-700 text-white">
                  Award Badge
                </Button>
              </CardContent>
            </Card>
          </Link>

          <Link href="/admin/appreciation/badges">
            <Card className="hover:border-indigo-300 hover:shadow-md transition-all cursor-pointer h-full">
              <CardHeader>
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-100 to-indigo-200 dark:from-indigo-900/30 dark:to-indigo-800/30 flex items-center justify-center mb-4">
                  <Settings className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                </div>
                <CardTitle>Manage Badge Library</CardTitle>
                <CardDescription>
                  Create, edit, and manage the badges available for awarding to students.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" className="w-full">
                  Manage Badges
                </Button>
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Info Section */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">How It Works</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="text-center p-4">
                <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-900/20 flex items-center justify-center mx-auto mb-4">
                  <span className="text-xl font-bold text-amber-600 dark:text-amber-400">1</span>
                </div>
                <h4 className="font-medium mb-2">Create Badges</h4>
                <p className="text-sm text-muted-foreground">
                  Admins create badge templates in the Badge Library with names and descriptions.
                </p>
              </div>
              <div className="text-center p-4">
                <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-900/20 flex items-center justify-center mx-auto mb-4">
                  <span className="text-xl font-bold text-amber-600 dark:text-amber-400">2</span>
                </div>
                <h4 className="font-medium mb-2">Award to Students</h4>
                <p className="text-sm text-muted-foreground">
                  Teachers select a student, choose a badge, and write a note explaining why.
                </p>
              </div>
              <div className="text-center p-4">
                <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-900/20 flex items-center justify-center mx-auto mb-4">
                  <span className="text-xl font-bold text-amber-600 dark:text-amber-400">3</span>
                </div>
                <h4 className="font-medium mb-2">Students Celebrate</h4>
                <p className="text-sm text-muted-foreground">
                  Students and parents can view all earned badges in the mobile app, organized by year.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
