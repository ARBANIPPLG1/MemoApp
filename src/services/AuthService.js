import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_ENDPOINTS } from '../config/api'; 

const AUTH_URL = API_ENDPOINTS.auth;
const TOKEN_KEY = 'userToken'; //menyimpan Token di AsyncStorage


/**
 * Menyimpan Token JWT ke AsyncStorage.
 * @param {string} token 
 */
const saveToken = async (token) => {
    try {
        console.debug('[AuthService] saveToken:', token?.slice ? token.slice(0, 20) + '...' : token);
        await AsyncStorage.setItem(TOKEN_KEY, token);
    } catch (error) {
        console.error('Gagal menyimpan token:', error);
    }
};

/**
 * Mengambil Token JWT dari AsyncStorage.
 * @returns {Promise<string | null>}
 */
const getToken = async () => {
    try {
        const t = await AsyncStorage.getItem(TOKEN_KEY);
        console.debug('[AuthService] getToken ->', t ? (t.slice ? t.slice(0,20) + '...' : t) : null);
        return t;
    } catch (error) {
        console.error('Gagal mengambil token:', error);
        return null;
    }
};

/**
 * Menghapus Token JWT (Logout).
 */
const removeToken = async () => {
    try {
        await AsyncStorage.removeItem(TOKEN_KEY);
    } catch (error) {
        console.error('Gagal menghapus token:', error);
    }
};

// --- Fungsi Bisnis (Login & Register) ---

/**
 * Mengirim permintaan Login ke auth.php.
 * @param {string} username 
 * @param {string} password 
 * @returns {Promise<object>} 
 */
const login = async (username, password) => {
    try {
        const response = await axios.post(AUTH_URL, {
            username,
            password,
            action: 'login',
        });

        // Debug: tampilkan bentuk respons agar kita yakin lokasi token
        console.debug('[AuthService] login response.data:', response.data);

        // Support beberapa kemungkinan struktur respons token
        const token = response.data?.user?.token ?? response.data?.token ?? response.data?.access_token;
        if (token) {
            await saveToken(token)
        }
        return response.data;

    } catch (error) {
        const message = error.response?.data?.message || 'Login gagal (Kesalahan Jaringan/Server).';
        throw new Error(message); 
    }
};

/**
 * Mengirim permintaan Register ke auth.php.
 * @param {string} username 
 * @param {string} password 
 * @param {string} confirm_password 
 * @returns {Promise<object>} 
 */
const register = async (username, password, confirm_password) => {
    try {
        const response = await axios.post(AUTH_URL, {
            username,
            password,
            confirm_password,
            action: 'register', 
        });
        return response.data;
    } catch (error) {
        const message = error.response?.data?.message || 'Registrasi gagal (Kesalahan Jaringan/Server).';
        throw new Error(message);
    }
};

export default {
    login,
    register,
    getToken,
    removeToken,
};