// FIX: Split Firebase 'app' imports into separate statements for values and types to resolve potential module resolution errors.
import { initializeApp } from 'firebase/app';
import type { FirebaseApp, FirebaseOptions } from 'firebase/app';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getAuth, Auth } from 'firebase/auth';

declare global {
    var __firebase_config: string | undefined;
    var __app_id: string | undefined;
    var __initial_auth_token: string | undefined;
}

export interface FirebaseServices {
    app: FirebaseApp;
    db: Firestore;
    auth: Auth;
}

export let isDemoMode = false;

let services: FirebaseServices | null = null;
let initializationPromise: Promise<FirebaseServices | null> | null = null;

const waitForConfig = (timeout = 3000): Promise<string | null> => {
    return new Promise((resolve) => {
        const startTime = Date.now();
        const check = () => {
            if (typeof window.__firebase_config !== 'undefined' && window.__firebase_config) {
                resolve(window.__firebase_config);
            } else if (Date.now() - startTime > timeout) {
                console.error("Firebase config not found in window.__firebase_config after waiting.");
                resolve(null);
            } else {
                setTimeout(check, 100);
            }
        };
        check();
    });
};

export function getFirebaseServices(): Promise<FirebaseServices | null> {
    if (services) {
        return Promise.resolve(services);
    }

    if (initializationPromise) {
        return initializationPromise;
    }
    
    initializationPromise = (async () => {
        const configStr = await waitForConfig();

        if (!configStr) {
            console.log("Enabling Demo Mode due to missing Firebase config.");
            isDemoMode = true;
            return null;
        }

        try {
            const firebaseConfig: FirebaseOptions = JSON.parse(configStr);
            
            if (!firebaseConfig.projectId) {
                console.error("Firebase config is missing 'projectId'. Enabling Demo Mode.");
                isDemoMode = true;
                return null;
            }
            
            const app = initializeApp(firebaseConfig);
            const db = getFirestore(app);
            const auth = getAuth(app);
            
            services = { app, db, auth };
            return services;
        } catch (error) {
            console.error("Failed to initialize Firebase from config:", error);
            console.log("Enabling Demo Mode.");
            isDemoMode = true;
            return null;
        }
    })();

    return initializationPromise;
}

export const appId = typeof window.__app_id !== 'undefined' ? window.__app_id : 'default-app-id';
export const initialAuthToken = typeof window.__initial_auth_token !== 'undefined' ? window.__initial_auth_token : null;

export const bookingsCollectionPath = `artifacts/${appId}/public/data/bookings`;