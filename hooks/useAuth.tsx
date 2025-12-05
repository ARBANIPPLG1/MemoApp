import React, { createContext, useContext, useEffect, useState } from 'react';
import AuthService from '../src/services/AuthService'; 
import { fetchMe } from '../src/services/DataService';


type User = {
    id: number; 
    username: string;
};

interface LoginResponse {
    message: string;
    user: {
        id: number;
        username: string;
        token: string;
    };
}

interface AuthContextType {
    user: User | null;
    isLoading: boolean;
    isFirstRun: boolean;
    login: (username: string, password: string) => Promise<void>; 
    logout: () => Promise<void>;
    register: (username: string, password: string, confirmPassword: string) => Promise<{ message: string }>;
    markFirstRunComplete: () => Promise<void>;
}


const AuthContext = createContext<AuthContextType | undefined>(undefined);


export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isFirstRun, setIsFirstRun] = useState(false);

    // Fungsi untuk mengecek token saat aplikasi dimuat pertama kali
    useEffect(() => {
        const loadToken = async () => {
            console.log('[AUTH] === STARTUP - Memulai loadToken ===');
            try {
                // 1. Cek apakah token ada di AsyncStorage
                const token = await AuthService.getToken();
                // console.log('[AUTH] Step 1: Cek token di AsyncStorage:', token ? 'Ada' : 'Tidak ada');
                
                if (token) {
                    // 2. Token ada, lakukan fetchMe() untuk verifikasi
                    console.log('[AUTH] Step 2: Token ada, jalankan fetchMe() untuk verifikasi...');
                    try {
                        const userDetails = await fetchMe();
                        // console.log('[AUTH] Step 3a: fetchMe() berhasil, user data loaded:', userDetails);
                        
                        // 3a. fetchMe berhasil, set user data
                        if (userDetails) {
                            setUser({
                                id: userDetails.id,
                                username: userDetails.username,
                            });
                            setIsFirstRun(false);
                            console.log('[AUTH] User data loaded, isFirstRun = false');
                            console.log('[AUTH] === ARAHKAN KE CAMERA ===');
                        }
                    } catch (fetchError: any) {
                        // 3b. fetchMe gagal, cek error type
                        console.error('[AUTH] Step 3b: fetchMe() error:', fetchError);
                        
                        if (fetchError?.response?.status === 401) {
                            console.log('[AUTH] Token invalid (401), hapus dari storage');
                            await AuthService.removeToken();
                            setIsFirstRun(true);
                            console.log('[AUTH] === ARAHKAN KE LOGIN ===');
                        } else {
                            console.log('[AUTH] Network/other error, keep token');
                        }
                    }
                } else {
                    console.log('[AUTH] Step 2: Token tidak ada di AsyncStorage');
                    console.log('[AUTH] Step 3: Set isFirstRun = true');
                    setIsFirstRun(true);
                    console.log('[AUTH] === ARAHKAN KE LOGIN ===');
                }
                
            } catch (error) {
                console.error('[AUTH] Unexpected error di loadToken:', error);
            } finally {
                console.log('[AUTH] Step 4: Set isLoading = false');
                setIsLoading(false);
            }
        };

        loadToken();
    }, []);

    // --- LOGIKA OTENTIKASI ---

    const login = async (username: string, password: string) => {
        console.log('[AUTH] === LOGIN DIMULAI ===');
        const data: LoginResponse = (await AuthService.login(username, password)) as LoginResponse;        
        console.log('[AUTH] Login berhasil, token diterima');
        
        setUser({ 
            id: data.user.id, 
            username: data.user.username 
        });
        setIsFirstRun(false);
        console.log('[AUTH] User data set, isFirstRun = false');
        console.log('[AUTH] === ARAHKAN KE CAMERA ===');
    };

    const logout = async () => {
        console.log('[AUTH] === LOGOUT ===');
        await AuthService.removeToken();
        setUser(null);
        setIsFirstRun(true);
        console.log('[AUTH] Token dihapus, isFirstRun = true');
        console.log('[AUTH] === ARAHKAN KE LOGIN ===');
    };
    
    const register = async (username: string, password: string, confirmPassword: string) => {
        console.log('[AUTH] === REGISTER DIMULAI ===');
        const response = await AuthService.register(username, password, confirmPassword); 
        console.log('[AUTH] Register berhasil');
        setIsFirstRun(false);
        console.log('[AUTH] isFirstRun = false');
        return response as { message: string};
    }

    const markFirstRunComplete = async () => {
        console.log('[AUTH] markFirstRunComplete dipanggil');
        setIsFirstRun(false);
    };

    const value: AuthContextType = { user, isLoading, isFirstRun, login, logout, register, markFirstRunComplete };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth harus digunakan di dalam AuthProvider');
    }
    return context;
};



