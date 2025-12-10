'use server';

import { lucia } from "@/lib/lucia/lucia";
import { cookies } from "next/headers";
import { getAuth } from "../queries/get-auth";
import { redirect } from "next/navigation";
import { logSuccess } from "@/lib/audit/log-audit-event";

export const signOut = async () => {
    const session = await getAuth();

    if (!session){
        redirect("/auth/login");
    }

    const sessionId = session?.session?.id;
    const userId = session?.user?.id;
    const userEmail = session?.user?.email;

    if (!sessionId) {
        redirect("/auth/login");
    }

    // Log logout before invalidating session
    if (userId) {
        await logSuccess("LOGOUT", "User", {
            userId,
            userEmail: userEmail || undefined,
            details: "User logged out",
        });
    }

    await lucia.invalidateSession(sessionId);
    const sessionCookie = lucia.createBlankSessionCookie();
    const cookieStore = await cookies();
    cookieStore.set(sessionCookie.name, sessionCookie.value, sessionCookie.attributes);
    redirect("/auth/login");
}