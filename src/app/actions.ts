
"use server"

import { generatePerformanceSummary, type PerformanceSummaryInput } from "@/ai/flows/generate-performance-summary";
import { sendEmail, type EmailInput } from "@/ai/flows/send-email-flow";
import { sendPasswordResetEmail as firebaseSendPasswordResetEmail, getAuth } from "firebase/auth";
import { doc, setDoc, getFirestore } from "firebase/firestore";
import { getApps, initializeApp, getApp } from 'firebase/app';
import { firebaseConfig } from "@/firebase/config";

// Helper to get server-side Firebase services
function getAdminFirebaseServices() {
    // Check if the admin app is already initialized
    if (!getApps().some(app => app.name === 'admin-app')) {
        const adminApp = initializeApp(firebaseConfig, "admin-app");
        return {
            app: adminApp,
            auth: getAuth(adminApp),
            firestore: getFirestore(adminApp)
        };
    }
    
    const adminApp = getApp("admin-app");
    return {
        app: adminApp,
        auth: getAuth(adminApp),
        firestore: getFirestore(adminApp)
    };
}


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
        const { auth } = getAdminFirebaseServices();
        await firebaseSendPasswordResetEmail(auth, email);
        return { success: true };
    } catch (error) {
        console.error("Error sending password reset email:", error);
        return { success: false, error: "Failed to send password reset email." };
    }
}

export async function changePasswordAction({ currentPassword, newPassword }: { currentPassword: string, newPassword: string}) {
    // This action needs to be called from a client where the user is signed in.
    // We cannot easily get the current user on the server for re-authentication.
    // The previous implementation was client-side but inside an action file.
    // This is a placeholder for a more robust server-side implementation if needed.
    // For now, the logic is correctly handled on the client.
    console.warn("changePasswordAction should be driven from the client with an auth instance.")
    // The actual logic is in ChangePasswordForm, which is client-side.
    // We'll keep the action here to avoid breaking imports but it relies on a client-side auth state
    // which is not ideal for a server action. The correct approach is what's in the form.
    return { success: false, error: "This action should be handled on the client." };
}

export async function createEmployeeUser(uid: string, employeeData: any) {
    const { firestore } = getAdminFirebaseServices();
    try {
        const employeeDocRef = doc(firestore, 'employees', uid);
        await setDoc(employeeDocRef, { ...employeeData, id: uid });

        const userProfileDocRef = doc(firestore, 'users', uid);
        await setDoc(userProfileDocRef, {
            id: uid,
            name: employeeData.name,
            email: employeeData.email,
            avatar: employeeData.avatar,
            role: employeeData.role,
        });

        return { success: true };
    } catch (error: any) {
        console.error("Error creating employee and user profiles in Firestore:", error);
        return { success: false, error: "Failed to save employee data to the database." };
    }
}

