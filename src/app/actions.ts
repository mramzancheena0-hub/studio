
"use server"

import { generatePerformanceSummary, type PerformanceSummaryInput } from "@/ai/flows/generate-performance-summary";
import { sendEmail, type EmailInput } from "@/ai/flows/send-email-flow";
import { initializeFirebase } from "@/firebase";
import { reauthenticateWithCredential, EmailAuthProvider, updatePassword, sendPasswordResetEmail as firebaseSendPasswordResetEmail } from "firebase/auth";

export async function getAiSummary(input: PerformanceSummaryInput) {
    try {
        const result = await generatePerformanceSummary(input);
        return { success: true, insights: result.summary };
    } catch (error) {
        console.error(error);
        return { success: false, error: "Failed to generate insights." };
    }
}

export async function sendEmailAction(input: EmailInput) {
    try {
        const result = await sendEmail(input);
        return { success: result.success };
    } catch (error) {
        console.error(error);
        return { success: false, error: "Failed to send email." };
    }
}

export async function sendPasswordResetAction(email: string) {
    try {
        // We need an auth instance on the server.
        // The client-side `getAuth()` won't work here.
        // This is a bit of a workaround to get a server-side auth context
        // to send the email. In a full-stack app with a backend,
        // you would use the Firebase Admin SDK.
        const { auth } = initializeFirebase();
        await firebaseSendPasswordResetEmail(auth, email);
        return { success: true };
    } catch (error) {
        console.error("Error sending password reset email:", error);
        return { success: false, error: "Failed to send password reset email." };
    }
}

export async function changePasswordAction({ currentPassword, newPassword }: { currentPassword: string, newPassword: string}) {
    try {
        const { auth } = initializeFirebase();
        const user = auth.currentUser;

        if (!user || !user.email) {
            return { success: false, error: "No user is currently signed in or user has no email." };
        }

        // Re-authenticate user
        const credential = EmailAuthProvider.credential(user.email, currentPassword);
        await reauthenticateWithCredential(user, credential);
        
        // If re-authentication is successful, update password
        await updatePassword(user, newPassword);

        return { success: true };
    } catch (error: any) {
        console.error("Error changing password:", error);
        let errorMessage = "Failed to change password. Please try again.";
        if (error.code === 'auth/wrong-password') {
            errorMessage = "Incorrect current password. Please try again.";
        }
        return { success: false, error: errorMessage };
    }
}
