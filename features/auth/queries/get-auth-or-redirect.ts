import { redirect } from "next/navigation";
import { getAuth } from "./get-auth";
import { getCurrentUser } from "./get-current-user";
import type { Session } from "lucia";

type FullUser = {
    id: string;
    username: string | null;
    email: string | null;
    firstName: string | null;
    lastName: string | null;
    picture: string | null;
    role: string;
};

// Function overloads
export function getAuthOrRedirect(): Promise<{ user: { id: string; username: string | null; email: string | null }; session: Session | null }>;
export function getAuthOrRedirect(getFullUserDetails: true): Promise<{ user: FullUser; session: Session | null }>;
export function getAuthOrRedirect(getFullUserDetails: false): Promise<{ user: { id: string; username: string | null; email: string | null }; session: Session | null }>;
export async function getAuthOrRedirect(getFullUserDetails?: boolean) {
    const auth = await getAuth();
    if (!auth.user) {
        return redirect("/auth/login");
    }
    
    if (getFullUserDetails) {
        const fullUser = await getCurrentUser();
        if (!fullUser) {
            return redirect("/auth/login");
        }
        return {
            user: fullUser,
            session: auth.session,
        } as { user: FullUser; session: Session | null };
    }
    
    return auth;
}